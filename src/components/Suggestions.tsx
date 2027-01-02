import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useMotionPreference } from "@/hooks/useMotionPreference";
import type { Ready } from "@/lib/aboutTalk";
import { frameTime } from "@/lib/spring";
import { partOnScreen, ROWS } from "@/lib/suggestionPlace";
import { AFTER, moveLines, paintWords, STAYS, type Line } from "@/lib/wordsCross";

/** Three questions, and the part of the page they belong to. The first set needs no `part`. */
export interface SuggestionSet { part?: string; ready: Ready[] }
/** The words on screen, the ones they are replacing, and which way the page went: 1 is down. */
interface Change { from: Ready[] | null; to: Ready[]; way: 1 | -1 }

const rows = [...Array(ROWS).keys()];

const useIsoEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;
const asksOf = (ready: Ready[]) => ready.map(({ ask }) => ask).join("|");

/**
 * Three questions above the chat box that belong to whatever is on screen. When the page moves on to another part,
 * the old words drift off the way the page is going while the next ones come in behind them, and the two cross.
 * Turning back midway turns the words back from wherever they are.
 */
export default function Suggestions({ sets, away, onPick }: { sets: SuggestionSet[]; away: boolean; onPick: (ready: Ready, words: HTMLElement) => void }) {
  const reduceMotion = useMotionPreference();
  const root = useRef<HTMLDivElement>(null);
  const lines = useRef<Line[]>([]);
  const [part, setPart] = useState(0);
  const next = sets[Math.min(part, sets.length - 1)].ready;
  const [{ from, to, way }, setChange] = useState<Change>({ from: null, to: next, way: 1 });
  /** The part the words on screen came from. */
  const shownPart = useRef(0);
  const partNow = useRef(part);
  partNow.current = part;
  const key = sets.map(({ part: at }) => at).join("|");
  const asks = asksOf(next);
  const goal = from && asks === asksOf(from) ? 0 : 1;
  const settled = asks === asksOf(to);

  useIsoEffect(() => {
    const parts = key.split("|").slice(1);
    if (!parts.length) { setPart(0); return; }
    const read = () => {
      // A part that isn't there never arrives.
      const tops = parts.map(at => document.querySelector(at)?.getBoundingClientRect().top ?? Infinity);
      return partOnScreen(tops, window.innerHeight, document.documentElement.scrollHeight - window.innerHeight - window.scrollY, window.scrollY);
    };
    const follow = () => setPart(read());
    // Opened partway down, the page starts with the right ones and nothing moves.
    const first = read();
    setPart(first);
    shownPart.current = first;
    setChange({ from: null, to: sets[first].ready, way: 1 });
    // Pictures and fonts can move the parts without a scroll.
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(follow);
    observer?.observe(document.documentElement);
    window.addEventListener("scroll", follow, { passive: true });
    return () => { observer?.disconnect(); window.removeEventListener("scroll", follow); };
  }, [key]);

  // One change at a time, so there are never three questions on one line. A part reached midway waits for it to finish.
  useEffect(() => {
    if (from || settled) return;
    const timer = window.setTimeout(() => {
      lines.current = rows.map(() => ({ at: 0, speed: 0, due: 0 }));
      const back = part < shownPart.current;
      shownPart.current = part;
      setChange({ from: to, to: next, way: back ? -1 : 1 });
    }, STAYS);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [asks, settled, from]);

  useIsoEffect(() => {
    if (!from) { root.current!.querySelectorAll("[data-words]").forEach(word => word.removeAttribute("style")); return; }
    const words = [...root.current!.querySelectorAll<HTMLElement>("[data-row]")];
    const start = performance.now();
    lines.current.forEach((line, row) => { line.due = start + row * AFTER; });
    const paint = () => words.forEach(word => {
      paintWords(word, lines.current[Number(word.dataset.row)].at, word.dataset.words === "old", way, reduceMotion);
    });
    paint();
    let last = start;
    let frame = requestAnimationFrame(function step(now) {
      const time = frameTime(now, last);
      last = now;
      const moving = moveLines(lines.current, goal, now, time);
      paint();
      if (moving) { frame = requestAnimationFrame(step); return; }
      if (!goal) shownPart.current = partNow.current;
      setChange({ from: null, to: goal ? to : from, way });
    });
    return () => cancelAnimationFrame(frame);
  }, [from, to, way, goal, reduceMotion]);

  return (
    <div ref={root} className="ask-suggestions" role="group" aria-label="Questions to ask" data-away={away || undefined} {...(away ? { inert: "" } : {})}>
      {rows.map(row => {
        const old = from?.[row], now = to[row];
        if (!now) return null;
        // A question in both sets stays where it is.
        const crossing = old && old.ask !== now.ask;
        return (
          <button key={row} type="button" onClick={event => {
            // Whichever words were easier to see are the ones that were meant.
            const meant = crossing && lines.current[row].at < .5 ? old : now;
            onPick(meant, event.currentTarget.querySelector<HTMLElement>(`[data-words="${meant === now ? "new" : "old"}"]`)!);
          }}>
            {crossing && <span key={old.ask} data-words="old" data-row={row} aria-hidden="true">{old.ask}</span>}
            <span key={now.ask} data-words="new" data-row={crossing ? row : undefined}>{now.ask}</span>
          </button>
        );
      })}
    </div>
  );
}
