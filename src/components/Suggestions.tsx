import { useEffect, useLayoutEffect, useState } from "react";
import type { Ready } from "@/lib/aboutTalk";
import { partOnScreen, ROWS } from "@/lib/suggestionPlace";

/** Three questions, and the part of the page they belong to. The first set needs no `part`. */
export interface SuggestionSet { part?: string; ready: Ready[] }

const rows = [...Array(ROWS).keys()];
/** The old words are gone before the new ones come. Matches the fade out in ask-box.css. */
const GONE = 220;

const useIsoEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

/**
 * Three questions above the chat box that belong to whatever is on screen. When the page moves on to another part,
 * the words blur and fade out where they are, and the next ones fade in and sharpen in the same place.
 */
export default function Suggestions({ sets, away, onPick }: { sets: SuggestionSet[]; away: boolean; onPick: (ready: Ready, words: HTMLElement) => void }) {
  const [part, setPart] = useState(0);
  const next = sets[Math.min(part, sets.length - 1)].ready;
  const [shown, setShown] = useState(next);
  const key = sets.map(({ part: at }) => at).join("|");
  const asks = next.map(({ ask }) => ask).join("|");
  const settled = asks === shown.map(({ ask }) => ask).join("|");

  useIsoEffect(() => {
    const parts = key.split("|").slice(1);
    if (!parts.length) { setPart(0); return; }
    const read = () => {
      // A part that isn't there never arrives.
      const tops = parts.map(at => document.querySelector(at)?.getBoundingClientRect().top ?? Infinity);
      return partOnScreen(tops, window.innerHeight, document.documentElement.scrollHeight - window.innerHeight - window.scrollY);
    };
    const follow = () => setPart(read());
    // Opened partway down, the page starts with the right ones and nothing fades.
    const first = read();
    setPart(first);
    setShown(sets[first].ready);
    // Pictures and fonts can move the parts without a scroll.
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(follow);
    observer?.observe(document.documentElement);
    window.addEventListener("scroll", follow, { passive: true });
    return () => { observer?.disconnect(); window.removeEventListener("scroll", follow); };
  }, [key]);

  // Every new part starts the wait again, so a fast scroll stays quiet until it lands. Scrolling straight back brings the same words back.
  useEffect(() => {
    if (settled) return;
    const timer = window.setTimeout(() => setShown(next), GONE);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [asks, settled]);

  return (
    <div className="ask-suggestions" role="group" aria-label="Questions to ask" data-away={away || undefined} {...(away ? { inert: "" } : {})}>
      {rows.map(row => shown[row] && (
        <button key={row} type="button" data-leaving={shown[row].ask !== next[row]?.ask || undefined} onClick={event => onPick(shown[row], event.currentTarget.firstElementChild as HTMLElement)}><span>{shown[row].ask}</span></button>
      ))}
    </div>
  );
}
