import { type ReactNode, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useMotionPreference } from "@/hooks/useMotionPreference";
import { fadeNames, openAt } from "@/lib/photoFade";
import "./swap-text.css";

/** How long a choice has to hold before its name shows, so a fast run through many shows only the last one. */
const HOLD = 90;

/** One line that never moves. The name on it melts into the next, in the same place, as under the photo row. */
export default function SwapText({ names, at, className = "" }: { names: ReactNode[]; at: number; className?: string }) {
  const reduced = useMotionPreference();
  const [shown, setShown] = useState(at);
  const lines = useRef<(HTMLSpanElement | null)[]>([]);
  const fade = useRef({ lead: openAt(at, names.length), shown: openAt(at, names.length) });
  useEffect(() => {
    if (at === shown) return;
    const timer = setTimeout(() => setShown(at), HOLD);
    return () => clearTimeout(timer);
  }, [at, shown]);
  useLayoutEffect(() => {
    const write = () => fade.current.shown.forEach((share, index) => { const line = lines.current[index]; if (line) line.style.opacity = share.toFixed(3); });
    const arrive = () => { fade.current = { lead: openAt(shown, names.length), shown: openAt(shown, names.length) }; };
    if (reduced || fade.current.shown[shown] > .998) { arrive(); write(); return; }
    let last = performance.now(), frame = 0;
    const step = (now: number) => {
      fade.current = fadeNames(fade.current, shown, Math.min(.034, Math.max(0, now - last) / 1000));
      last = now;
      if (fade.current.shown[shown] > .998) arrive();
      else frame = requestAnimationFrame(step);
      write();
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [shown, reduced, names.length]);
  return <p className={`swap-text ${className}`} aria-hidden="true">{names.map((name, index) => <span key={index} ref={node => { lines.current[index] = node; }} data-on={index === shown || undefined}>{name}</span>)}</p>;
}
