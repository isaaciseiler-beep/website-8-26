import { useSyncExternalStore } from "react";
import type { ChatApiResponse } from "@/lib/chatClient";
import { loadLive } from "@/lib/live";
import type { LocalEngine, LocalOffer, Turn } from "@/lib/localEngine";
import { wantsToWrite } from "@/lib/wantsToWrite";

/** What the chat still has to say about the move, in its own words. */
export type News = "downloading" | "complete" | "failed";

/** Where the chat's answers come from: the hosted model, or one on the visitor's own computer.
 * It starts hosted. Nothing downloads, and nothing switches, without a click. */
export interface Mind {
  stage: "hosted" | "starting" | "local";
  offer: LocalOffer | null;
  /** This computer has been looked at, whatever was found. */
  looked?: boolean;
  /** From 0 to 1, while it downloads. */
  progress: number;
  news?: News;
}
const START: Mind = { stage: "hosted", offer: null, progress: 0 };
let mind = START;
let engine: LocalEngine | null = null;
let opening: AbortController | null = null;
let answering: AbortController | null = null;
let looked = false;
/** Someone is speaking, and speech is written down on a server, so the switch waits for them to finish. */
let held = false;
const listeners = new Set<() => void>();
const set = (next: Partial<Mind>) => { mind = { ...mind, ...next }; listeners.forEach(notify => notify()); };
const subscribe = (notify: () => void) => { listeners.add(notify); return () => { listeners.delete(notify); }; };

export const mindNow = () => mind;
export const useChatMind = () => useSyncExternalStore(subscribe, mindNow, () => START);

/** Finds out what this computer can do. It downloads nothing. */
export const lookForLocal = async () => {
  if (looked) return;
  looked = true;
  try { set({ offer: await (await import("@/lib/localEngine")).findLocal(), looked: true }); } catch { set({ looked: true }); /* The hosted chat is all there is. */ }
};

/** Everything a local answer needs besides the model, fetched ahead so the chat still works with the internet off. */
const loadParts = () => Promise.all([import("@/lib/localNotes"), loadLive()]);

/** The browser asks once whether the site may say when the download is complete. It asks only as a download is started by a click. */
const askToNotify = () => {
  if (typeof Notification === "undefined" || Notification.permission !== "default") return;
  // Older browsers answer some other way, or not at all. The chat says it too.
  try { void Promise.resolve(Notification.requestPermission()).catch(() => undefined); } catch { /* As above. */ }
};
const notify = () => {
  if (typeof Notification === "undefined" || Notification.permission !== "granted" || !document.hidden && document.hasFocus()) return;
  try {
    const note = new Notification("The download is complete", { body: "The chat now runs on your computer.", tag: "local-chat" });
    note.onclick = () => { window.focus(); note.close(); };
  } catch { /* The chat says it too. */ }
};
/** A real download was announced, so its end is too. A model that was already here just starts. */
let announced = false;
const switchOver = () => { set({ stage: "local", news: announced ? "complete" : undefined }); if (announced) notify(); announced = false; };
/** The chat has said it. */
export const toldNews = (news: News) => { if (mind.news === news) set({ news: undefined }); };
export const holdSwitch = (hold: boolean) => {
  held = hold;
  if (!held && engine && mind.stage === "starting") switchOver();
};

/** The card has said it is a download, so a click on Local is a yes to it. A model that is already here just starts. */
export const chooseLocal = () => {
  const { offer } = mind;
  if (!offer || mind.stage !== "hosted") return;
  if (engine) set({ stage: "local", news: undefined });
  else if (!offer.size) void startLocal();
  else if (offer.saved) void startSaved(offer);
  else { askToNotify(); void startLocal(true); }
};

/** Its files are here from an earlier visit, unless they were cleared since the page opened. Then it is a download again, and it waits for the next click. */
const startSaved = async (offer: LocalOffer) => {
  const { isSaved } = await import("@/lib/localEngine");
  const saved = await isSaved(offer);
  if (mind.stage !== "hosted") return;
  if (saved) void startLocal();
  else set({ offer: { ...offer, saved: false } });
};

const startLocal = async (downloading = false) => {
  const { offer } = mind;
  if (!offer || mind.stage === "starting") return;
  const current = opening = new AbortController();
  announced = downloading;
  set({ stage: "starting", progress: 0, news: downloading ? "downloading" : undefined });
  try {
    const [{ openLocal }] = await Promise.all([import("@/lib/localEngine"), loadParts()]);
    const opened = await openLocal(offer, progress => { if (opening === current) set({ progress }); }, current.signal);
    if (opening !== current) { opened.close(); return; }
    engine = opened;
    // Its files are here now, so moving back and forth is no download.
    if (offer.size) set({ offer: { ...offer, saved: true } });
    if (!held) switchOver();
  } catch {
    if (opening === current) { announced = false; set({ stage: "hosted", news: "failed" }); }
  } finally { if (opening === current) opening = null; }
};

export const chooseHosted = () => {
  opening?.abort(new Error("Stopped"));
  opening = null;
  answering?.abort(new Error("Stopped"));
  announced = false;
  set({ stage: "hosted", news: undefined });
};

/** Longer than this and something is wrong. */
const PATIENCE = 90_000;
const MOST_CHARS = 700;

/** Asks the model on this computer. The question goes nowhere else, and a failure is never passed on to the hosted model. */
export const askLocalAssistant = async (turns: Turn[], about?: string): Promise<ChatApiResponse> => {
  const question = turns[turns.length - 1]?.content ?? "";
  if (wantsToWrite(question)) return { message: "Happy to pass that on.", contact: "form" };
  if (!engine) throw new Error("The local model isn't ready");
  answering?.abort(new Error("A newer question came in"));
  const current = answering = new AbortController();
  const late = setTimeout(() => current.abort(new Error("Took too long")), PATIENCE);
  // A model that has crashed never answers, so stopping can't wait for it.
  const stopped = new Promise<never>((_, reject) => current.signal.addEventListener("abort", () => reject(current.signal.reason), { once: true }));
  stopped.catch(() => undefined);
  try {
    const [{ planLocal }] = await loadParts();
    const plan = planLocal(turns, about);
    if ("reply" in plan) return plan.reply;
    const recent = turns.slice(-plan.turns).map(({ role, content }) => ({ role, content: content.slice(0, 800) }));
    // A conversation has to open with the visitor.
    if (recent[0]?.role === "assistant") recent.shift();
    const reply = (await Promise.race([engine.ask(plan.instructions, recent, current.signal), stopped])).replace(/\s+/g, " ").trim();
    if (!reply) throw new Error("The local model said nothing");
    const whole = reply.slice(0, MOST_CHARS);
    const end = Math.max(whole.lastIndexOf(". "), whole.lastIndexOf("? "), whole.lastIndexOf("! "), /[.!?]$/.test(whole) ? whole.length - 1 : -1);
    return plan.finish(end > 0 ? whole.slice(0, end + 1) : whole);
  } finally { clearTimeout(late); if (answering === current) answering = null; }
};

/** For tests. */
export const resetMind = () => { opening?.abort(); answering?.abort(); engine?.close(); engine = opening = answering = null; looked = held = announced = false; set({ ...START, looked: undefined, news: undefined }); };
