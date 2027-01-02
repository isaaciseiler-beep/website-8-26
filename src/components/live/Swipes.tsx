import { type KeyboardEvent, type PointerEvent, useEffect, useRef, useState } from "react";
import { motionReduced } from "@/hooks/useMotionPreference";
import type { LiveProps } from "@/lib/live";
import { frameTime, spring } from "@/lib/spring";

const PULL = 15;

/** One huge number, or one quote, with the next waiting beside it. One place in the row moves everything, so a push can be caught midway. */
export const swipes = (all: { big: string; line: string }[], label: string, words = false) => function Swipes({ old }: LiveProps) {
  const LAST = all.length - 1;
  const within = (place: number) => Math.max(0, Math.min(LAST, place));
  const row = useRef<HTMLDivElement>(null);
  const now = useRef({ at: old || motionReduced() ? 0 : .6, speed: 0, goal: 0 });
  const frame = useRef(0);
  const last = useRef(0);
  const finger = useRef<{ id: number; x: number; from: number; wide: number; moved: boolean; trail: { x: number; time: number }[] } | null>(null);
  const [shown, setShown] = useState(0);

  const numbers = () => [...row.current?.children ?? []] as HTMLElement[];
  const draw = () => {
    const { at } = now.current, spans = numbers();
    if (!spans.length) return;
    const first = Math.floor(within(at)), left = spans[first].offsetLeft;
    const next = spans[Math.min(LAST, first + 1)].offsetLeft;
    // Past either end it gives a little.
    const over = (at - within(at)) * 90;
    row.current!.style.transform = `translate3d(${(-(left + (next - left) * (within(at) - first)) - over).toFixed(1)}px, 0, 0)`;
    spans.forEach((number, index) => { number.style.opacity = String(1 - .82 * Math.min(1, Math.abs(index - at))); });
    setShown(Math.round(within(at)));
  };
  const step = (time: number) => {
    const state = now.current;
    const left = spring({ at: state.at - state.goal, speed: state.speed }, frameTime(time, last.current), PULL, .86);
    last.current = time;
    const there = Math.abs(left.at) < .001 && Math.abs(left.speed) < .02;
    state.at = there ? state.goal : state.goal + left.at;
    state.speed = there ? 0 : left.speed;
    draw();
    frame.current = there ? 0 : requestAnimationFrame(step);
  };
  const go = (goal: number) => {
    now.current.goal = goal;
    if (motionReduced()) { Object.assign(now.current, { at: goal, speed: 0 }); draw(); return; }
    if (frame.current) return;
    last.current = performance.now();
    frame.current = requestAnimationFrame(step);
  };
  useEffect(() => {
    draw();
    void document.fonts?.ready.then(() => { if (row.current) draw(); });
    const timer = window.setTimeout(() => go(0), 320);
    return () => { window.clearTimeout(timer); cancelAnimationFrame(frame.current); frame.current = 0; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const down = (event: PointerEvent<HTMLElement>) => {
    if (!event.isPrimary || event.button) return;
    cancelAnimationFrame(frame.current);
    frame.current = 0;
    now.current.speed = 0;
    const from = now.current.at, spans = numbers(), here = Math.round(within(from));
    finger.current = { id: event.pointerId, x: event.clientX, from, wide: Math.max(140, spans[here].offsetWidth), moved: false, trail: [{ x: event.clientX, time: event.timeStamp }] };
    event.currentTarget.setPointerCapture?.(event.pointerId);
  };
  const move = (event: PointerEvent<HTMLElement>) => {
    const held = finger.current;
    if (!held || event.pointerId !== held.id) return;
    const across = held.x - event.clientX;
    if (Math.abs(across) > 5) held.moved = true;
    held.trail = [...held.trail.filter(({ time }) => event.timeStamp - time < 90), { x: event.clientX, time: event.timeStamp }];
    if (!held.moved) return;
    now.current.at = held.from + across / held.wide;
    draw();
  };
  const up = (event: PointerEvent<HTMLElement>) => {
    const held = finger.current;
    if (!held || event.pointerId !== held.id) return;
    finger.current = null;
    const start = Math.round(within(held.from));
    // A tap goes on to the next one, and from the last back to the first.
    if (!held.moved) { go(event.type === "pointercancel" ? start : start === LAST ? 0 : start + 1); return; }
    const [from] = held.trail, to = held.trail[held.trail.length - 1];
    const speed = event.type === "pointercancel" || event.timeStamp - to.time > 60 || to.time - from.time < 8 ? 0 : (from.x - to.x) / (to.time - from.time) * 1000 / held.wide;
    now.current.speed = speed;
    const going = now.current.at + speed * .18 - start;
    go(within(start + (Math.abs(going) > .2 ? Math.sign(going) * Math.max(1, Math.round(Math.abs(going))) : 0)));
  };
  const key = (event: KeyboardEvent) => {
    const goal = { ArrowRight: shown + 1, ArrowLeft: shown - 1, Home: 0, End: LAST }[event.key];
    if (goal === undefined) return;
    event.preventDefault();
    go(within(goal));
  };
  return (
    <div className="live-figures" data-words={words || undefined}>
      <div className="live-figures-frame" data-held="" role="slider" tabIndex={0} aria-label={label} aria-valuemin={1} aria-valuemax={all.length} aria-valuenow={shown + 1} aria-valuetext={`${all[shown].big} ${all[shown].line}`}
        onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onKeyDown={key}>
        <div ref={row}>{all.map(({ big, line }) => <span key={line}>{big}</span>)}</div>
      </div>
      <p className="live-line" aria-hidden="true"><span>{all[shown].line}</span></p>
    </div>
  );
};
