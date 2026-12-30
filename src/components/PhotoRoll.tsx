import { type KeyboardEvent, type MouseEvent, type PointerEvent, type ReactNode, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useMotionPreference } from "@/hooks/useMotionPreference";
import { featuredPhotos } from "@/lib/photoAlbums";
import { layoutRoll, openWidth, photoAt, rollRest, type RollSizes } from "@/lib/photoRoll";
import { spring } from "@/lib/photoStripMotion";
import "./photo-roll.css";

/** One photo from each place, ordered so that neighbors differ in color. A phone has room for the first seven. */
const PICKS = ["22", "26", "15", "31", "13", "11", "03", "33", "32", "41"];
const PHOTOS = PICKS.flatMap(id => featuredPhotos.filter(({ large }) => large.endsWith(`/${id}-l.jpg`)));
const START = 2;
const GAP = 3;
const albumLink = ({ folder }: { folder: string }) => `/photos?album=${encodeURIComponent(folder)}`;
/** Where it was left, so coming back from an album finds that photo open. */
let rested: number | null = null;

/** A roller of photos: one is open, the rest are slices. Pointing at a slice rolls it open, and a click opens its album. The photos themselves never stretch. Each is only uncovered. Nothing is written on them: the open one is named on the line below, beside whatever link is passed in. */
export default function PhotoRoll({ children }: { children?: ReactNode }) {
  const reduced = useMotionPreference();
  const navigate = useNavigate();
  const [start] = useState(() => rested ?? START);
  const frame = useRef<HTMLDivElement>(null);
  const slides = useRef<(HTMLAnchorElement | null)[]>([]);
  const names = useRef<(HTMLSpanElement | null)[]>([]);
  const sizes = useRef<RollSizes>({ width: 0, count: PHOTOS.length, slim: 24, gap: GAP });
  const roll = useRef({ at: start, speed: 0, to: start });
  const running = useRef(0);
  const drag = useRef<{ id: number; x: number; from: number; at: number; time: number; last: number; speed: number; moved: boolean } | null>(null);
  const suppressClick = useRef(false);
  const [count, setCount] = useState(PHOTOS.length);
  const [near, setNear] = useState(rested !== null);
  const [open, setOpen] = useState(start);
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
      // One name leaves before the next arrives, so the two are never read at once.
      const name = names.current[index];
      if (name) name.style.opacity = Math.max(0, (share - .5) * 2).toFixed(3);
    });
    setOpen(Math.round(roll.current.at));
  }, []);
  const go = useCallback((to: number) => {
    roll.current.to = Math.max(0, Math.min(sizes.current.count - 1, to));
    rested = Math.round(roll.current.to);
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

  // Scrolling and rolling also send pointer events, from a pointer that hasn't moved. Only a hand on it counts.
  const still = useRef(false);
  useEffect(() => {
    let x = NaN, y = NaN;
    const watch = (event: globalThis.PointerEvent) => { still.current = event.clientX === x && event.clientY === y; x = event.clientX; y = event.clientY; };
    window.addEventListener("pointermove", watch, { capture: true, passive: true });
    return () => window.removeEventListener("pointermove", watch, { capture: true });
  }, []);
  /** Opens the photo that is pointed at, judged by where the row will rest and not by what is passing underneath. */
  const point = (event: PointerEvent) => {
    const index = photoAt(event.clientX - frame.current!.getBoundingClientRect().left, Math.round(roll.current.to), sizes.current);
    if (index !== null && index !== roll.current.to) go(index);
  };
  const mouse = useRef(false);
  const press = (event: PointerEvent) => {
    suppressClick.current = false;
    mouse.current = event.pointerType === "mouse";
    if (mouse.current) { if (event.button === 0) point(event); return; }
    if (!event.isPrimary) return;
    drag.current = { id: event.pointerId, x: event.clientX, from: Math.round(roll.current.to), at: roll.current.at, time: event.timeStamp, last: event.clientX, speed: 0, moved: false };
  };
  const move = (event: PointerEvent) => {
    if (event.pointerType === "mouse") { if (!still.current) point(event); return; }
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
  const click = (event: MouseEvent) => {
    if (event.detail === 0) return;
    // With a mouse, one click opens the album of the photo that was pointed at, even while it is still rolling open.
    if (mouse.current && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
      event.preventDefault();
      event.stopPropagation();
      const photo = PHOTOS[Math.round(roll.current.to)];
      navigate(albumLink(photo), { state: { lead: photo.photo } });
      return;
    }
    if (!suppressClick.current) return;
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

  return <>
    <div ref={frame} className="photo-roll" role="group" aria-label="Photo albums. Use the arrow keys to move through them." onKeyDown={key} onClickCapture={click} onDragStart={event => event.preventDefault()}
      onPointerDown={press} onPointerMove={move} onPointerUp={lift} onPointerCancel={lift}>
      {PHOTOS.slice(0, count).map(({ folder, location, large, small, photo }, index) => (
        <Link key={large} ref={node => { slides.current[index] = node; }} to={albumLink({ folder })} state={{ lead: photo }} draggable={false} aria-label={`${location} photos`} tabIndex={index === open ? 0 : -1}
          onClick={event => {
            // A tap on a slice opens it. A tap on the open photo opens its album.
            if (event.detail === 0 || mouse.current || Math.round(roll.current.to) === index) return;
            event.preventDefault();
            go(index);
          }}>
          {near && <img src={failed.has(large) ? small : large} alt="" decoding="async" draggable={false} {...(index === start ? {} : { fetchpriority: "low" })}
            onLoad={event => { event.currentTarget.dataset.loaded = ""; }} onError={() => setFailed(known => new Set(known).add(large))} />}
        </Link>
      ))}
    </div>
    <div className="photo-roll-line">
      <p aria-hidden="true">{PHOTOS.slice(0, count).map(({ large, location }, index) => <span key={large} ref={node => { names.current[index] = node; }}>{location}</span>)}</p>
      {children}
    </div>
  </>;
}
