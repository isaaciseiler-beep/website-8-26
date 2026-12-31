import { useSyncExternalStore } from "react";

/**
 * Counting visits. Every page view is counted, and only the site's own cookie ties them together. The server holds the
 * rules (server/visits.ts): where a visitor has to say yes first, it sets nothing and answers "ask", and everywhere
 * else it answers "tell". The choice itself is kept in this browser, for as long as the cookie would be.
 */
type Said = "yes" | "no" | "seen";
export type CookieNoteKind = "ask" | "tell";
interface Visits { note: CookieNoteKind | null; said: Said | null; on: boolean }

const KEY = "cookies";
const LASTS = 180 * 86_400_000;
/** Nothing is counted anywhere else. */
const COUNTED = /^\/(?:(?:about|work|photos|agents|projects\/[a-z0-9-]{1,100}|writing(?:\/[a-z0-9-]{1,100})?)\/?)?$/;

const read = (): Said | null => {
  try {
    const { said, at } = JSON.parse(localStorage.getItem(KEY) ?? "null") ?? {};
    return ["yes", "no", "seen"].includes(said) && Date.now() - at < LASTS ? said : null;
  } catch { return null; }
};
let now: Visits = { note: null, said: typeof window === "undefined" ? null : read(), on: false };
const listeners = new Set<() => void>();
const change = (next: Partial<Visits>) => { now = { ...now, ...next }; listeners.forEach(listener => listener()); };
const choose = (said: Said, next: Partial<Visits> = {}) => {
  try { localStorage.setItem(KEY, JSON.stringify({ said, at: Date.now() })); } catch { /* It holds until the page closes. */ }
  change({ said, note: null, ...next });
};

/** The browser's own "do not sell or share" signal, which counts as a no. */
export const browserSaysNo = () => Boolean((navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl);
/** On a preview, ?cookies=ask or ?cookies=tell shows that note. */
const wanted = () => location.hostname === "seiler.page" ? null : new URLSearchParams(location.search).get("cookies");

/** One at a time, so the first answer has set the cookie before the next is sent. */
let line: Promise<unknown> = Promise.resolve();
const send = (method: "POST" | "DELETE", body?: () => object) => line = line.then(async () => {
  const content = body?.();
  const response = await fetch("/api/visits", { method, headers: { "Content-Type": "application/json" }, body: content && JSON.stringify(content), keepalive: true });
  if (!response.ok || method === "DELETE") return;
  const { note, on } = await response.json() as { note?: CookieNoteKind | null; on?: boolean };
  // A no said while this was on its way wins.
  if (now.said === "no") return;
  // So does a yes, and a note that was already read.
  change({ note: now.said === "yes" || now.said && note === "tell" ? null : note ?? null, on: Boolean(on) });
}).catch(() => { /* A visit that can't be counted is only not counted. */ });

/** Isaac's own browser, once it has been in /admin. It isn't counted. */
const MINE = "mine";
export const leaveMeOut = () => { try { localStorage.setItem(MINE, "yes"); } catch { /* Then it is counted. */ } change({ note: null }); };
const mine = () => { try { return localStorage.getItem(MINE) === "yes" && !wanted(); } catch { return false; } };

const count = (kind: "page" | "accept" | "question", name: string, from?: string) => {
  if (mine()) return;
  const as = wanted() ?? undefined;
  // Writing has no room for the note, so until it has been answered or read elsewhere, nobody is remembered there.
  void send("POST", () => ({ kind, name, from, as, said: browserSaysNo() ? "no" : now.said ?? (name.startsWith("/writing") ? "no" : null) }));
};

let page = "", arrived = false, source: string | undefined;
/** The page now on screen. Where someone came from is only the other site's name, and only once. */
export const countPage = (pathname: string) => {
  if (!COUNTED.test(pathname)) { page = ""; return; }
  if (page === pathname) return;
  page = pathname;
  const first = !arrived;
  arrived = true;
  if (first) try { source = document.referrer ? new URL(document.referrer).hostname : undefined; } catch { /* Not an address. */ }
  if (source === location.hostname) source = undefined;
  count("page", pathname, first ? source : undefined);
};
/** A suggested question that was tapped, by its own id. What someone types is never sent here. */
export const countQuestion = (id: string) => { if (now.on) count("question", id.replace(/-linked$/, "")); };

export const allowCookies = () => {
  choose("yes");
  if (page) count("accept", page, source);
};
export const refuseCookies = () => {
  choose("no", { on: false });
  // Whatever was counted before goes too.
  void send("DELETE");
};
export const dismissNote = () => choose("seen");

const subscribe = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; };
export const useVisits = () => useSyncExternalStore(subscribe, () => now, () => now);
