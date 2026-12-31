import type { ComponentType } from "react";
import type { Ready } from "./aboutTalk";

/** An answer to touch, under its words. */
export interface LiveProps {
  /** It was here when the page opened, so it doesn't arrive again. */
  old: boolean;
  /** Sends one of the written questions, starting from the words that were tapped. */
  onAsk: (ready: Ready, words: HTMLElement) => void;
}
export type LiveView = ComponentType<LiveProps>;
