import type { ComponentType } from "react";
import type { Ready } from "./aboutTalk";

/** An answer to touch, under its words. */
export interface LiveProps {
  /** It was here when the page opened, so it doesn't arrive again. */
  old: boolean;
  /** Sends one of the written questions, starting from the words that were tapped. */
  onAsk: (ready: Ready, words: HTMLElement) => void;
  /** What the question named, where there is one thing to start at. */
  pick?: string;
}
export type LiveView = ComponentType<LiveProps>;
export type LiveName = "start" | "work" | "best" | "career" | "bars" | "table" | "map" | "gaps" | "guess" | "photos" | "report" | "rebrand" | "quotes" | "story" | "coverage" | "products";

let views: Record<LiveName, LiveView> | null = null;
export const liveNow = () => views;
/** They arrive while the dots show, so the page itself never waits for them. If they can't, the words are still the answer,
 * so nothing reloads and the conversation stays. */
export const loadLive = async () => {
  if (views) return;
  try { views = (await import("@/components/live")).default; } catch { /* The next answer tries again. */ }
};
