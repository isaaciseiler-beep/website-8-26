import { type KeyboardEvent, type PointerEvent, useEffect, useRef, useState } from "react";
import { motionReduced } from "@/hooks/useMotionPreference";

/** One of many, picked by pointing or dragging along them. As it arrives, the light runs along all of them once and stops at the first, which shows what can be done. */
export function useScrub(count: number, along: "x" | "y", old: boolean) {
  const [at, setAt] = useState(0);
  const run = useRef(0);
  useEffect(() => {
    if (old || motionReduced()) return;
    let start = 0;
    const step = (now: number) => {
      start ||= now + 420;
      const share = Math.min(1, Math.max(0, now - start) / 900);
      setAt(Math.round((count - 1) * (1 - share) ** 2.2));
      run.current = share < 1 ? requestAnimationFrame(step) : 0;
    };
    setAt(count - 1);
    run.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(run.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const pick = (next: number) => { cancelAnimationFrame(run.current); setAt(Math.max(0, Math.min(count - 1, next))); };
  const point = (event: PointerEvent<HTMLElement>) => {
    const { left, top, width, height } = event.currentTarget.getBoundingClientRect();
    pick(Math.floor((along === "x" ? (event.clientX - left) / width : (event.clientY - top) / height) * count));
  };
  const key = (event: KeyboardEvent) => {
    const next = { ArrowRight: at + 1, ArrowDown: at + 1, ArrowLeft: at - 1, ArrowUp: at - 1, Home: 0, End: count - 1 }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    pick(next);
  };
  return { at, held: { "data-held": "", role: "slider", tabIndex: 0, "aria-valuemin": 1, "aria-valuemax": count, "aria-valuenow": at + 1, onPointerDown: point, onPointerMove: point, onKeyDown: key } as const };
}
