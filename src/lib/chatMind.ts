import { useSyncExternalStore } from "react";
import type { ChatApiResponse } from "@/lib/chatClient";
import { loadLive } from "@/lib/live";
import type { LocalEngine, LocalOffer, Turn } from "@/lib/localEngine";
import { wantsToWrite } from "@/lib/wantsToWrite";

/** Where the chat's answers come from: the hosted model, or one on the visitor's own computer.
 * It starts hosted. Nothing downloads, and nothing switches, without a click. */
export interface Mind {
  stage: "hosted" | "asking" | "starting" | "local";
  offer: LocalOffer | null;
  /** This computer has been looked at, whatever was found. */
  looked?: boolean;
  /** From 0 to 1, while it downloads. */
  progress: number;
  failed?: boolean;
  /** It has just switched over, and nothing has been asked since. */
  fresh?: boolean;
  /** The visitor asked to be told when it is ready. */
  notify?: "on" | "blocked";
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

const canNotify = () => typeof Notification !== "undefined" && Notification.permission !== "denied";
/** Asks the browser only when the visitor presses the button for it. */
export const notifyWhenReady = async () => {
  if (!canNotify()) { set({ notify: "blocked" }); return; }
  const answer = await Notification.requestPermission().catch(() => "denied");
  set({ notify: answer === "granted" ? "on" : "blocked" });
};
const tell = () => {
  if (mind.notify !== "on" || !document.hidden) return;
  try {
    const note = new Notification("The chat now runs on your computer", { body: "New messages stay on this machine.", tag: "local-chat" });
    note.onclick = () => { window.focus(); note.close(); };
  } catch { /* The line over the box says it too. */ }
};
const switchOver = () => { set({ stage: "local", fresh: true }); tell(); };
export const holdSwitch = (hold: boolean) => {
  held = hold;
  if (!held && engine && mind.stage === "starting") switchOver();
};

/** A download is explained before it starts. A model that is already here just starts. */
export const chooseLocal = () => {
  if (!mind.offer || mind.stage !== "hosted") return;
  if (engine) set({ stage: "local", failed: false, fresh: true });
  else if (!mind.offer.size) void startLocal();
  else if (mind.offer.saved) void startSaved(mind.offer);
  else set({ stage: "asking", failed: false });
};

/** Its files are here from an earlier visit, unless they were cleared since the page opened. Then it is a download again, and it asks. */
const startSaved = async (offer: LocalOffer) => {
  const { isSaved } = await import("@/lib/localEngine");
  const saved = await isSaved(offer);
  if (mind.stage !== "hosted") return;
  if (saved) void startLocal();
  else set({ offer: { ...offer, saved: false }, stage: "asking", failed: false });
};

export const startLocal = async () => {
  const { offer } = mind;
  if (!offer || mind.stage === "starting") return;
  const current = opening = new AbortController();
  set({ stage: "starting", progress: 0, failed: false, fresh: false });
  try {
    const [{ openLocal }] = await Promise.all([import("@/lib/localEngine"), loadParts()]);
    const opened = await openLocal(offer, progress => { if (opening === current) set({ progress }); }, current.signal);
    if (opening !== current) { opened.close(); return; }
    engine = opened;
    if (!held) switchOver();
  } catch {
    if (opening === current) set({ stage: "hosted", failed: true });
  } finally { if (opening === current) opening = null; }
};

export const chooseHosted = () => {
  opening?.abort(new Error("Stopped"));
  opening = null;
  answering?.abort(new Error("Stopped"));
  set({ stage: "hosted", failed: false, fresh: false });
};

/** The news of the switch has been read once something is asked, whoever answers it. */
export const noted = () => { if (mind.fresh) set({ fresh: false }); };

/** Longer than this and something is wrong. */
const PATIENCE = 90_000;
const MOST_CHARS = 700;

/** Asks the model on this computer. The question goes nowhere else, and a failure is never passed on to the hosted model. */
export const askLocalAssistant = async (turns: Turn[], about?: string): Promise<ChatApiResponse> => {
  const question = turns[turns.length - 1]?.content ?? "";
  if (wantsToWrite(question)) return { message: "Happy to pass that on.", contact: "form" };
  if (!engine) throw new Error("The local model isn't ready");
  noted();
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
export const resetMind = () => { opening?.abort(); answering?.abort(); engine?.close(); engine = opening = answering = null; looked = held = false; set({ ...START, looked: undefined, failed: undefined, fresh: undefined, notify: undefined }); };
