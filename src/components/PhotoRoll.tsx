import { type KeyboardEvent, type MouseEvent, type PointerEvent, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useMotionPreference } from "@/hooks/useMotionPreference";
import { featuredPhotos } from "@/lib/photoAlbums";
import { layoutRoll, openWidth, rollAt, rollRest, type RollSizes } from "@/lib/photoRoll";
import { spring } from "@/lib/photoStripMotion";
import "./photo-roll.css";

/** One photo from each place, ordered so that neighbors differ in color. A phone has room for the first seven. */
const PICKS = ["22", "26", "15", "31", "13", "11", "03", "33", "32", "41"];
const PHOTOS = PICKS.flatMap(id => featuredPhotos.filter(({ large }) => large.endsWith(`/${id}-l.jpg`)));
const START = 2;
const GAP = 3;

/** A roller of photos: one is open, the rest are slices, and moving across it rolls them open one after another. The photos themselves never stretch. Each is only uncovered. */
export default function PhotoRoll() {
  const reduced = useMotionPreference();
  const frame = useRef<HTMLDivElement>(null);
  const slides = useRef<(HTMLAnchorElement | null)[]>([]);
  const sizes = useRef<RollSizes>({ width: 0, count: PHOTOS.length, slim: 24, gap: GAP });
  const roll = useRef({ at: START, speed: 0, to: START });
  const running = useRef(0);
  const drag = useRef<{ id: number; x: number; from: number; at: number; time: number; last: number; speed: number; moved: boolean } | null>(null);
  const suppressClick = useRef(false);
  const [count, setCount] = useState(PHOTOS.length);
  const [near, setNear] = useState(false);
  const [open, setOpen] = useState(START);
  const [failed, setFailed] = useState<ReadonlySet<string>>(() => new Set());

  const draw = useCallback(() => {
    const full = openWidth(sizes.current);
    if (!sizes.current.width) return;
    layoutRoll(roll.current.at, sizes.current).forEach(({ x, width, open: share }, index) => {
      const slide = slides.current[index];
      if (!slide) return;
      const cut = (full - width) / 2;
      // Every photo keeps its full size and only its window moves, so nothing is laid out again.
      slide.style.transform = `translate3d(${(x - cut).toFixed(2)}px, 0, 0)`;
      slide.style.clipPath = `inset(0 ${cut.toFixed(2)}px)`;
      slide.style.setProperty("--named", Math.max(0, (share - .6) / .4).toFixed(3));
    });
    setOpen(Math.round(roll.current.at));
  }, []);
  const go = useCallback((to: number) => {
    roll.current.to = Math.max(0, Math.min(sizes.current.count - 1, to));
    if (reduced) { roll.current = { at: Math.round(roll.current.to), speed: 0, to: roll.current.to }; draw(); return; }
    if (running.current) return;
    let last = performance.now();
    const step = (now: number) => {
      const next = spring(roll.current.at, roll.current.speed, roll.current.to, Math.min(.034, Math.max(0, now - last) / 1000));
      last = now;
      const done = Math.abs(next.value - roll.current.to) < .0004 && Math.abs(next.velocity) < .004;
      roll.current.at = done ? roll.current.to : next.value;
      roll.current.speed = done ? 0 : next.velocity;
      draw();
      running.current = done ? 0 : requestAnimationFrame(step);
    };
    running.current = requestAnimationFrame(step);
  }, [draw, reduced]);
  const stop = () => { cancelAnimationFrame(running.current); running.current = 0; };

  useLayoutEffect(() => {
    const element = frame.current;
    if (!element) return;
    const measure = () => {
      const width = element.clientWidth;
      const next = width < 560 ? Math.min(7, PHOTOS.length) : PHOTOS.length;
      sizes.current = { width, count: next, slim: Math.max(13, Math.min(30, width * .028)), gap: GAP };
      element.style.setProperty("--open", `${openWidth(sizes.current)}px`);
      setCount(next);
      if (roll.current.to > next - 1) { roll.current = { at: next - 1, speed: 0, to: next - 1 }; }
      draw();
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => { observer.disconnect(); stop(); };
  }, [draw]);
  // A slide that has just been added needs its place.
  useLayoutEffect(draw, [count, draw]);

  // Photos arrive a screen ahead, so nothing is still loading when the row comes into view.
  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") { setNear(true); return; }
    const observer = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) { setNear(true); observer.disconnect(); } }, { rootMargin: "120% 0px" });
    observer.observe(frame.current!);
    return () => observer.disconnect();
  }, []);

  const place = (event: PointerEvent) => event.clientX - frame.current!.getBoundingClientRect().left;
  const press = (event: PointerEvent) => {
    suppressClick.current = false;
    if (event.pointerType === "mouse" || !event.isPrimary) return;
    drag.current = { id: event.pointerId, x: event.clientX, from: Math.round(roll.current.to), at: roll.current.at, time: event.timeStamp, last: event.clientX, speed: 0, moved: false };
  };
  const move = (event: PointerEvent) => {
    if (event.pointerType === "mouse") { go(rollAt(place(event), sizes.current)); return; }
    const current = drag.current;
    if (!current || current.id !== event.pointerId) return;
    if (!current.moved) {
      if (Math.abs(event.clientX - current.x) < 7) return;
      current.moved = suppressClick.current = true;
      current.x = event.clientX;
      current.at = roll.current.at;
      frame.current!.setPointerCapture?.(event.pointerId);
      stop();
    }
    // The edge between two photos stays under the finger.
    const reach = openWidth(sizes.current) - sizes.current.slim;
    const at = Math.max(0, Math.min(sizes.current.count - 1, current.at - (event.clientX - current.x) / reach));
    const speed = -(event.clientX - current.last) / reach * 1000 / Math.max(4, event.timeStamp - current.time);
    current.speed = current.speed * .4 + speed * .6;
    current.last = event.clientX;
    current.time = event.timeStamp;
    roll.current = { at, speed: 0, to: at };
    draw();
  };
  const lift = (event: PointerEvent) => {
    const current = drag.current;
    if (!current || current.id !== event.pointerId) return;
    drag.current = null;
    if (!current.moved) return;
    const speed = event.type === "pointerup" && event.timeStamp - current.time < 90 ? current.speed : 0;
    roll.current.speed = Math.max(-6, Math.min(6, speed));
    go(rollRest(roll.current.at, speed, current.from, sizes.current.count));
  };
  /** Leaving lets it come to rest on the photo it was closest to. */
  const leave = (event: PointerEvent) => { if (event.pointerType === "mouse") go(Math.round(roll.current.to)); };
  const click = (event: MouseEvent) => {
    if (!suppressClick.current || event.detail === 0) return;
    suppressClick.current = false;
    event.preventDefault();
    event.stopPropagation();
  };
  const key = (event: KeyboardEvent) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const from = Math.round(roll.current.to);
    const to = event.key === "ArrowRight" ? from + 1 : event.key === "ArrowLeft" ? from - 1 : event.key === "Home" ? 0 : event.key === "End" ? count - 1 : null;
    if (to === null) return;
    event.preventDefault();
    const next = Math.max(0, Math.min(count - 1, to));
    go(next);
    slides.current[next]?.focus({ preventScroll: true });
  };

  return (
    <div ref={frame} className="photo-roll" role="group" aria-label="Photo albums. Use the arrow keys to move through them." onKeyDown={key} onClickCapture={click} onDragStart={event => event.preventDefault()}
      onPointerDown={press} onPointerMove={move} onPointerUp={lift} onPointerCancel={lift} onPointerLeave={leave}>
      {PHOTOS.slice(0, count).map(({ folder, location, large, small }, index) => (
        <Link key={large} ref={node => { slides.current[index] = node; }} to={`/photos?album=${encodeURIComponent(folder)}`} draggable={false} aria-label={`${location} photos`} tabIndex={index === open ? 0 : -1}
          onClick={event => {
            // A tap on a slice opens it. A tap on the open photo opens its album.
            if (event.detail === 0 || Math.round(roll.current.to) === index) return;
            event.preventDefault();
            go(index);
          }}>
          {near && <img src={failed.has(large) ? small : large} alt="" decoding="async" draggable={false} {...(index === START ? {} : { fetchpriority: "low" })}
            onLoad={event => { event.currentTarget.dataset.loaded = ""; }} onError={() => setFailed(known => new Set(known).add(large))} />}
          <span className="photo-roll-name" aria-hidden="true">{location}</span>
        </Link>
      ))}
    </div>
  );
}
