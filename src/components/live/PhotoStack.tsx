import { type KeyboardEvent, type PointerEvent, useEffect, useRef, useState } from "react";
import { motionReduced } from "@/hooks/useMotionPreference";
import type { LiveProps } from "@/lib/live";
import { featuredPhotos } from "@/lib/photoAlbums";
import { frameTime, spring } from "@/lib/spring";

/** One from each of these albums, sharp and quick to load. */
const PICKS = ["06", "38", "28", "16", "33", "02", "13", "31"];
const photos = PICKS.map(id => featuredPhotos.find(({ large }) => large === `/photo-strip/${id}-l.jpg`)!).filter(Boolean);
const COUNT = photos.length;
const PULL = 15;
/** How many show under the top one. */
const UNDER = 2;
/** Each photo lies a little crooked, and straightens as it comes to the top. */
const TILT = [-2.4, 3.1, -1.6, 2.2, -3, 1.8, -2, 2.7];
/** How far out a photo goes when it leaves, in its own widths: past the side of the window. */
const REACH = 1.15;
const wrap = (place: number) => ((place % COUNT) + COUNT) % COUNT;

/** A pile of photos, the way Messages stacks them. One number, the place in the pile, moves everything, so a throw can be caught midway. */
export default function PhotoStack({ old }: LiveProps) {
  const cards = useRef<(HTMLElement | null)[]>([]);
  const pile = useRef<HTMLDivElement>(null);
  /** Where it is, how fast it goes, where it is headed, and how far the pile has fanned out. */
  const now = useRef({ /** How far a finger has picked the top one up. */ lift: 0, at: 0, speed: 0, goal: 0, fan: old || motionReduced() ? 0 : 1, fanSpeed: 0 });
  const frame = useRef(0);
  const last = useRef(0);
  const finger = useRef<{ id: number; x: number; from: number; moved: boolean; trail: { x: number; time: number }[] } | null>(null);
  const [top, setTop] = useState(0);

  const draw = () => {
    const { at, fan, lift } = now.current;
    const width = pile.current?.offsetWidth ?? 0;
    cards.current.forEach((card, index) => {
      if (!card) return;
      let under = wrap(index - at);
      // The last stretch of the circle is the photo that is leaving.
      if (under > COUNT - 1) under -= COUNT;
      const gone = Math.max(0, -under), depth = Math.min(Math.max(0, under), UNDER + 1);
      card.style.transform = gone
        ? `translate3d(${(-gone * width * REACH).toFixed(1)}px, ${(gone * gone * 14).toFixed(1)}px, 0) rotate(${(-gone * 9).toFixed(2)}deg) scale(${(1 + lift * .025).toFixed(4)})`
        : `translate3d(${(Math.min(depth, UNDER) * 19 * (1 - fan)).toFixed(1)}px, 0, 0) rotate(${(TILT[index] * Math.min(1, depth) * (1 - fan)).toFixed(2)}deg) scale(${(1 - Math.min(depth, UNDER) * .05 + (depth < .5 ? lift * .025 : 0)).toFixed(4)})`;
      card.style.zIndex = String(COUNT - Math.ceil(under));
      card.style.opacity = String(gone ? Math.min(1, (1 - gone) * 5) : Math.min(1, Math.max(0, UNDER + 1 - under)));
      card.style.setProperty("--shade", String(Math.min(.5, depth * .22)));
    });
    setTop(wrap(Math.round(at)));
  };
  const step = (time: number) => {
    const state = now.current, passed = frameTime(time, last.current);
    last.current = time;
    const fan = spring({ at: state.fan, speed: state.fanSpeed }, passed, 9, .7);
    state.fan = fan.at;
    state.fanSpeed = fan.speed;
    state.lift += ((finger.current ? 1 : 0) - state.lift) * (1 - Math.exp(-passed * 16));
    let there = Math.abs(fan.at) < .002 && Math.abs(fan.speed) < .02 && !finger.current && state.lift < .01;
    if (there) state.fan = state.fanSpeed = state.lift = 0;
    if (!finger.current) {
      const left = spring({ at: state.at - state.goal, speed: state.speed }, passed, PULL);
      const rest = Math.abs(left.at) < .001 && Math.abs(left.speed) < .02;
      state.at = rest ? state.goal : state.goal + left.at;
      state.speed = rest ? 0 : left.speed;
      there &&= rest;
    }
    draw();
    frame.current = there ? 0 : requestAnimationFrame(step);
  };
  const go = () => { if (frame.current) return; last.current = performance.now(); frame.current = requestAnimationFrame(step); };
  const turn = (by: number) => {
    const state = now.current;
    state.goal += by;
    if (motionReduced()) { state.at = state.goal; draw(); } else go();
  };
  useEffect(() => { draw(); const timer = window.setTimeout(go, 380); return () => { window.clearTimeout(timer); cancelAnimationFrame(frame.current); frame.current = 0; }; }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const down = (event: PointerEvent<HTMLElement>) => {
    if (!event.isPrimary || event.button) return;
    finger.current = { id: event.pointerId, x: event.clientX, from: now.current.at, moved: false, trail: [{ x: event.clientX, time: event.timeStamp }] };
    now.current.speed = 0;
    event.currentTarget.setPointerCapture?.(event.pointerId);
    if (!motionReduced()) go();
  };
  const move = (event: PointerEvent<HTMLElement>) => {
    const held = finger.current;
    if (!held || event.pointerId !== held.id) return;
    const across = held.x - event.clientX;
    if (Math.abs(across) > 5) held.moved = true;
    held.trail = [...held.trail.filter(({ time }) => event.timeStamp - time < 90), { x: event.clientX, time: event.timeStamp }];
    if (!held.moved) return;
    // One photo at a time, however far the finger goes.
    now.current.at = held.from + Math.max(-1, Math.min(1, across / ((pile.current?.offsetWidth ?? 1) * REACH)));
    draw();
  };
  const up = (event: PointerEvent<HTMLElement>) => {
    const held = finger.current;
    if (!held || event.pointerId !== held.id) return;
    finger.current = null;
    if (!held.moved) { if (event.type === "pointerup") turn(1); else go(); return; }
    const [from] = held.trail, to = held.trail[held.trail.length - 1];
    const speed = event.type === "pointercancel" || event.timeStamp - to.time > 60 || to.time - from.time < 8 ? 0 : (from.x - to.x) / (to.time - from.time) * 1000 / ((pile.current?.offsetWidth ?? 1) * REACH);
    const state = now.current;
    const start = Math.round(held.from);
    state.speed = speed;
    // A short push is enough.
    const going = state.at + speed * .18 - start;
    state.goal = start + (Math.abs(going) > .2 ? Math.sign(going) : 0);
    if (motionReduced()) { state.at = state.goal; state.speed = 0; draw(); } else go();
  };
  const key = (event: KeyboardEvent) => {
    const by = { ArrowRight: 1, ArrowLeft: -1, Enter: 1, " ": 1 }[event.key];
    if (!by) return;
    event.preventDefault();
    turn(by);
  };
  return (
    <div className="live-photos">
      <div ref={pile} className="live-pile" data-held="" role="button" tabIndex={0} aria-label={`Photo from ${photos[top].location}. Next photo`} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onKeyDown={key}>
        {photos.map(({ large }, index) => <span key={large} ref={element => { cards.current[index] = element; }}><img src={large} alt="" draggable={false} decoding="async" /></span>)}
      </div>
      <p className="live-line" aria-hidden="true"><span>{photos[top].location}</span></p>
    </div>
  );
}
