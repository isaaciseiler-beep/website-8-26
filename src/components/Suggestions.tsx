import { useLayoutEffect, useRef, useState } from "react";
import { useMotionPreference } from "@/hooks/useMotionPreference";
import type { Ready } from "@/lib/aboutTalk";
import { placeOf, rowTurn, ROWS, scrollRoll, startRoll, stepRoll } from "@/lib/suggestionRoll";

/** Three questions, and the part of the page they belong to. The first set needs no `part`. */
export interface SuggestionSet { part?: string; ready: Ready[] }

const rows = [...Array(ROWS).keys()];

/**
 * Three questions above the chat box that belong to whatever is on screen. As one part of the page gives way to the next,
 * the words turn over inside their shapes by as much as the page has scrolled, and each shape eases to its new width.
 */
export default function Suggestions({ sets, away, onPick }: { sets: SuggestionSet[]; away: boolean; onPick: (ready: Ready) => void }) {
  const list = useRef<HTMLDivElement>(null);
  const reduced = useMotionPreference();
  const [shown, setShown] = useState(0);
  const key = sets.map(({ part }) => part).join("|");
  // A question can give its place to another while the page stands still.
  const asks = sets.flatMap(({ ready }) => ready.map(({ ask }) => ask)).join("|");

  useLayoutEffect(() => {
    const buttons = [...list.current?.querySelectorAll("button") ?? []];
    const words = buttons.map(button => [...button.querySelectorAll<HTMLElement>("i")]);
    const parts = key.split("|").slice(1);
    let widths: number[][] = [];
    let height = 0;
    let frame = 0;
    let last = 0;
    const read = () => {
      // A part that isn't there keeps its place in the count without ever arriving.
      const tops = parts.map(part => document.querySelector(part)?.getBoundingClientRect().top ?? Infinity);
      return placeOf(tops, window.innerHeight, document.documentElement.scrollHeight - window.innerHeight - window.scrollY);
    };
    const roll = startRoll(read(), performance.now());

    const paint = () => {
      const low = Math.min(roll.from, roll.to);
      const high = Math.max(roll.from, roll.to);
      buttons.forEach((button, row) => {
        const turn = low === high ? 0 : rowTurn(roll, row);
        const [before, after] = [widths[row][low], widths[row][high]];
        // The button is as wide as the wider of the two, and only its shape moves. At rest it is exactly its words.
        const room = Math.max(before, after);
        button.style.width = `${room}px`;
        button.style.setProperty("--cut", `${(room - before - (after - before) * turn).toFixed(2)}px`);
        words[row].forEach((word, set) => {
          const here = set === low ? 1 - turn : set === high ? turn : 0;
          word.style.visibility = here ? "" : "hidden";
          word.style.opacity = `${here}`;
          word.style.transform = here ? `translateY(${((set === low ? -turn : 1 - turn) * height).toFixed(2)}px)` : "";
        });
      });
      setShown(roll.part < .5 ? roll.from : roll.to);
    };
    const measure = () => {
      widths = words.map(row => row.map(word => Math.ceil(word.getBoundingClientRect().width)));
      // Small windows show only the first.
      height = Math.max(0, ...buttons.map(button => button.offsetHeight));
      paint();
    };
    const step = (now: number) => {
      const time = Math.min(.034, Math.max(0, now - last) / 1000);
      last = now;
      const going = stepRoll(roll, now, time);
      paint();
      frame = going ? requestAnimationFrame(step) : 0;
    };
    const follow = () => {
      const place = read();
      if (reduced) {
        const near = Math.round(place);
        if (near !== roll.from) { Object.assign(roll, startRoll(place)); paint(); }
        return;
      }
      const now = performance.now();
      scrollRoll(roll, place, now);
      if (!frame && (roll.from !== roll.to || roll.near !== roll.from)) { last = now; frame = requestAnimationFrame(step); }
    };
    measure();
    void document.fonts?.ready.then(measure);
    // Pictures and fonts can move the parts without a scroll.
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(entries => {
      if (entries.some(({ target }) => target === list.current)) measure();
      follow();
    });
    observer?.observe(document.documentElement);
    if (list.current) observer?.observe(list.current);
    window.addEventListener("scroll", follow, { passive: true });
    return () => { cancelAnimationFrame(frame); observer?.disconnect(); window.removeEventListener("scroll", follow); };
  }, [key, asks, reduced]);

  // A set can be shorter on a page with fewer parts than the last one.
  const current = sets[Math.min(shown, sets.length - 1)].ready;
  return (
    <div ref={list} className="ask-suggestions" role="group" aria-label="Questions to ask" data-away={away || undefined} {...(away ? { inert: "" } : {})}>
      {rows.map(row => (
        <button key={row} type="button" aria-label={current[row].ask} onClick={() => onPick(current[row])}>
          <span aria-hidden="true">{sets.map(({ ready }, set) => <i key={set}>{ready[row].ask}</i>)}</span>
        </button>
      ))}
    </div>
  );
}
