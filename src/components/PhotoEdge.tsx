import { type KeyboardEvent, type MouseEvent, type PointerEvent, type ReactNode, useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { PHOTOS } from "@/components/PhotoRoll";
import { useMotionPreference } from "@/hooks/useMotionPreference";
import { photoAt } from "@/lib/photoRoll";
import { around, edgeCut, EDGE_HURRY, EDGE_RATE, moveEdge, swipeGoes, type Edge } from "@/lib/photoStill";
import { albumOf, COUNT, FadingName, REST, useKept, usePile } from "./photoStillParts";
import "./photo-still.css";

interface Turn { from: number; to: number; fromLeft: boolean; edge: Edge; goal: 0 | 1 }

/** One large still photo. Moving across it uncovers another with a single straight edge that travels the way the hand does, while both pictures hold still. Where the pointer is across the frame picks the place. A turn always finishes before the next starts, so there are never more than two, and a quick pass goes straight to where it stops. */
export default function PhotoEdge({ children }: { children?: ReactNode }) {
  const reduced = useMotionPreference();
  const [start, keep] = useKept();
  const { frame, images, pile, unpack, whenReady } = usePile(start);
  /** The place that is named and that a click opens. */
  const [named, setNamed] = useState(start);
  const up = useRef(start);
  /** Where it should end up. */
  const goal = useRef(start);
  const turn = useRef<Turn | null>(null);
  const running = useRef(0), rest = useRef(0);
  const drag = useRef<{ id: number; x: number; y: number; last: number; time: number; speed: number; base: number; moved: boolean } | null>(null);
  const swiped = useRef(false);

  const draw = useCallback(() => {
    const now = turn.current, width = frame.current!.clientWidth;
    images.current.forEach((image, index) => {
      if (!image) return;
      const seen = now ? index === now.from || index === now.to : index === up.current;
      image.style.visibility = seen ? "visible" : "hidden";
      const over = now?.to === index;
      image.style.zIndex = over ? "1" : "0";
      const [left, right] = over ? edgeCut(now!.edge.shown, now!.fromLeft, width) : [0, 0];
      image.style.clipPath = over ? `inset(0 ${right.toFixed(2)}px 0 ${left.toFixed(2)}px)` : "none";
    });
  }, [frame, images]);
  const name = useCallback((index: number) => { setNamed(index); keep(index); }, [keep]);

  const run = useCallback(() => {
    if (running.current) return;
    let last = performance.now();
    const step = (now: number) => {
      const seconds = Math.min(.034, Math.max(0, now - last) / 1000);
      last = now;
      running.current = 0;
      const current = turn.current;
      if (!current) return;
      // Sent somewhere else meanwhile, it finishes this turn a little sooner.
      const settled = goal.current === (current.goal ? current.to : current.from);
      current.edge = moveEdge(current.edge, current.goal, seconds, settled ? EDGE_RATE : EDGE_HURRY);
      if (Math.abs(current.edge.shown - current.goal) < .0008) {
        up.current = current.goal ? current.to : current.from;
        turn.current = null;
        draw();
        if (!settled) seek.current();
        return;
      }
      draw();
      running.current = requestAnimationFrame(step);
    };
    running.current = requestAnimationFrame(step);
  }, [draw]);
  /** Sets off for the goal, unless a turn is under way. Turning back to the photo just left takes the edge back. */
  const seek = useRef(() => {});
  seek.current = () => {
    const to = goal.current, current = turn.current;
    if (drag.current?.moved) return;
    if (current) { if (to === current.to) current.goal = 1; else if (to === current.from) current.goal = 0; run(); return; }
    if (to === up.current) return;
    if (reduced) { up.current = to; draw(); return; }
    turn.current = { from: up.current, to, fromLeft: to > up.current, edge: { lead: 0, shown: 0 }, goal: 1 };
    run();
  };
  const go = (index: number) => whenReady(index, () => { goal.current = index; name(index); seek.current(); });
  useEffect(() => () => { cancelAnimationFrame(running.current); running.current = 0; clearTimeout(rest.current); }, []);

  // Scrolling sends pointer events too, from a pointer that hasn't moved.
  const spot = useRef({ x: NaN, y: NaN, index: start });
  const point = (event: PointerEvent) => {
    if (event.clientX === spot.current.x && event.clientY === spot.current.y) return;
    const box = frame.current!.getBoundingClientRect();
    const index = photoAt(event.clientX - box.left, spot.current.index, { width: box.width, count: COUNT, shown: COUNT, slim: 0, gap: 0 });
    const changed = index !== spot.current.index;
    spot.current = { x: event.clientX, y: event.clientY, index };
    if (!changed) return;
    void unpack(index);
    clearTimeout(rest.current);
    rest.current = window.setTimeout(() => go(index), REST);
  };
  const press = (event: PointerEvent) => {
    swiped.current = false;
    if (event.pointerType === "mouse" || !event.isPrimary) return;
    drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY, last: event.clientX, time: event.timeStamp, speed: 0, base: 0, moved: false };
    // Either neighbor may be next.
    for (const step of [-1, 1]) void unpack(around(goal.current + step, COUNT));
  };
  const move = (event: PointerEvent) => {
    if (event.pointerType === "mouse") { point(event); return; }
    const current = drag.current;
    if (!current || current.id !== event.pointerId) return;
    const width = frame.current!.clientWidth;
    if (!current.moved) {
      if (Math.abs(event.clientX - current.x) < 7) return;
      current.moved = swiped.current = true;
      frame.current!.setPointerCapture?.(event.pointerId);
      cancelAnimationFrame(running.current);
      running.current = 0;
      current.x = event.clientX;
      // Caught midway, the edge goes on from where it is.
      const caught = turn.current;
      current.base = caught ? (caught.fromLeft ? 1 : -1) * caught.edge.shown : 0;
    }
    // The edge moves with the finger: from the right side when swiping left, and from the left side when swiping right.
    const pull = Math.max(-1, Math.min(1, current.base + (event.clientX - current.x) / width));
    const fromLeft = pull > 0;
    if (!turn.current || turn.current.fromLeft !== fromLeft) {
      const from = turn.current?.from ?? up.current;
      turn.current = { from, to: around(from + (fromLeft ? -1 : 1), COUNT), fromLeft, edge: { lead: 0, shown: 0 }, goal: 1 };
    }
    const shown = images.current[turn.current.to]?.naturalWidth ? Math.abs(pull) : 0;
    turn.current.edge = { lead: shown, shown };
    current.speed = current.speed * .4 + (event.clientX - current.last) / width * 1000 / Math.max(4, event.timeStamp - current.time) * .6;
    current.last = event.clientX;
    current.time = event.timeStamp;
    draw();
  };
  const lift = (event: PointerEvent) => {
    const current = drag.current;
    if (!current || current.id !== event.pointerId) return;
    drag.current = null;
    const now = turn.current;
    if (!current.moved || !now) return;
    const speed = event.type === "pointerup" && event.timeStamp - current.time < 90 ? current.speed * (now.fromLeft ? 1 : -1) : 0;
    now.goal = now.edge.shown > 0 && swipeGoes(now.edge.shown, speed) ? 1 : 0;
    // The lead sets the edge off at the finger's speed.
    now.edge.lead = Math.max(0, Math.min(1, now.edge.shown + speed / EDGE_RATE));
    goal.current = now.goal ? now.to : now.from;
    name(goal.current);
    if (reduced) { up.current = goal.current; turn.current = null; draw(); } else run();
  };
  const click = (event: MouseEvent) => { if (event.detail !== 0 && swiped.current) { swiped.current = false; event.preventDefault(); event.stopPropagation(); } };
  const key = (event: KeyboardEvent) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const to = { ArrowRight: named + 1, ArrowLeft: named - 1, Home: 0, End: COUNT - 1 }[event.key];
    if (to === undefined) return;
    event.preventDefault();
    go(Math.max(0, Math.min(COUNT - 1, to)));
  };

  return <>
    <div ref={frame} className="photo-still photo-edge pulse-frame" role="group" aria-label="Photo albums. Use the arrow keys to move through them." onKeyDown={key} onClickCapture={click} onDragStart={event => event.preventDefault()}
      onPointerDown={press} onPointerMove={move} onPointerUp={lift} onPointerCancel={lift}>
      <Link {...albumOf(named)} aria-label={`${PHOTOS[named].location} photos`} draggable={false}>{pile}</Link>
    </div>
    <div className="photo-roll-line"><FadingName index={named} />{children}</div>
  </>;
}
