import { type CSSProperties, type KeyboardEvent, type MouseEvent, type PointerEvent, type ReactNode, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useMotionPreference } from "@/hooks/useMotionPreference";
import { albumPhotos, albums, featuredPhotos } from "@/lib/photoAlbums";
import { fadeNames, openAt } from "@/lib/photoFade";
import { driftOf, glide, homeOf, layoutRoll, letGo, nameAt, openWidth, photoAt, rollRest, rollSizes, widen, type RollMotion, type RollSizes } from "@/lib/photoRoll";
import { sizedPhoto } from "@/lib/photoSize";
import "./photo-roll.css";

/** One photo from every place, ordered so that neighbors differ in color.
   Each is framed so that the edge it shows while closed has something in it: the tram's side, the car's tail light, the orange boat. The number is how far across the photo the frame sits, in percent. */
const PICKS: [id: string, across: number][] = [["22", 0], ["26", 100], ["15", 20], ["31", 50], ["13", 40], ["11", 20], ["43", 0], ["33", 10], ["32", 40], ["28", 20], ["42", 10], ["british-columbia/1651174A", 75], ["03", 60], ["01", 50], ["Indonesia/EDAAD852", 50], ["38", 80], ["Japan/D988EE3F", 50], ["41", 30], ["02", 5]];
/** Each is asked for at the size it is drawn. `large` stands in if that copy fails. */
export const PHOTOS = PICKS.flatMap(([id, across]) => {
  const made = featuredPhotos.find(({ large }) => large.endsWith(`/${id}-l.jpg`));
  if (made) return [{ ...made, across }];
  const album = albums.find(({ folder }) => id.startsWith(`${folder}/`));
  const photo = album && albumPhotos(album).find(src => src.includes(`/${id}`));
  return album && photo ? [{ folder: album.folder, location: album.location, photo, large: photo, across }] : [];
});
const START = 2;
const albumLink = ({ folder }: { folder: string }) => `/photos?album=${encodeURIComponent(folder)}`;
/** Where it was left, so coming back from an album finds that photo open. */
let rested: number | null = null;

/** A row of photos: one is open, the rest are slices. Where the pointer is across the row picks the photo, and a click opens its album. One number says where the row is, and it eases to where it should be. Every photo is pinned to the page and only its edges slide, so a picture never moves or stretches. Nothing is written on them: the open one is named on the line below, beside whatever link is passed in. */
export default function PhotoRoll({ children }: { children?: ReactNode }) {
  const reduced = useMotionPreference();
  const navigate = useNavigate();
  const [start] = useState(() => rested ?? START);
  const frame = useRef<HTMLDivElement>(null);
  const slides = useRef<(HTMLAnchorElement | null)[]>([]);
  const sizes = useRef<RollSizes>(rollSizes(0, PHOTOS.length));
  /** Where the row is, and the photo it is going to. */
  const roll = useRef<RollMotion & { to: number }>({ at: start, speed: 0, open: openAt(start, PHOTOS.length), to: start });
  const running = useRef(0);
  const names = useRef<(HTMLSpanElement | null)[]>([]);
  const fade = useRef({ lead: openAt(start, PHOTOS.length), shown: openAt(start, PHOTOS.length) });
  const drag = useRef<{ id: number; x: number; from: number; at: number; time: number; last: number; speed: number; now: number; moved: boolean } | null>(null);
  const suppressClick = useRef(false);
  const track = useRef<HTMLDivElement>(null);
  /** Photos past this one wait until the row comes near them. */
  const [reached, setReached] = useState(PHOTOS.length);
  const [near, setNear] = useState(rested !== null);
  const [open, setOpen] = useState(start);
  const [named, setNamed] = useState(start);
  const [failed, setFailed] = useState<ReadonlySet<string>>(() => new Set());

  const draw = useCallback(() => {
    if (!sizes.current.width) return;
    const full = openWidth(sizes.current);
    const { open: shares, speed } = roll.current;
    setNamed(shown => nameAt(shown, shares));
    track.current!.style.transform = `translate3d(${-driftOf(shares, sizes.current).toFixed(2)}px, 0, 0)`;
    layoutRoll(widen(shares, speed, sizes.current), sizes.current).forEach(({ x, width }, index) => {
      const slide = slides.current[index];
      if (!slide) return;
      const left = x - homeOf(index, sizes.current);
      slide.style.clipPath = `inset(0 ${Math.max(0, full - left - width).toFixed(2)}px 0 ${Math.max(0, left).toFixed(2)}px)`;
    });
  }, []);
  /** Puts the row somewhere at once. */
  const place = useCallback((position: number) => {
    roll.current = { at: position, speed: 0, open: openAt(position, PHOTOS.length), to: position };
    draw();
  }, [draw]);
  const go = useCallback((to: number) => {
    const next = Math.max(0, Math.min(sizes.current.count - 1, to));
    roll.current.to = rested = next;
    setOpen(next);
    setReached(known => Math.max(known, next + sizes.current.shown));
    if (reduced) { place(next); return; }
    if (running.current) return;
    let last = performance.now();
    const step = (now: number) => {
      const seconds = Math.min(.034, Math.max(0, now - last) / 1000);
      last = now;
      const { to } = roll.current;
      const next = glide(roll.current, to, seconds);
      if (Math.abs(next.speed) < .004 && next.open[to] > .9996) { running.current = 0; place(to); return; }
      roll.current = { ...next, to };
      draw();
      running.current = requestAnimationFrame(step);
    };
    running.current = requestAnimationFrame(step);
  }, [draw, place, reduced]);
  // The names fade on their own, so they are as smooth under a finger as under a pointer.
  useLayoutEffect(() => {
    const write = () => fade.current.shown.forEach((share, index) => { const name = names.current[index]; if (name) name.style.opacity = share.toFixed(3); });
    if (reduced) { fade.current = { lead: openAt(named, PHOTOS.length), shown: openAt(named, PHOTOS.length) }; write(); return; }
    write();
    let last = performance.now(), frame = 0;
    const step = (now: number) => {
      fade.current = fadeNames(fade.current, named, Math.min(.034, Math.max(0, now - last) / 1000));
      last = now;
      if (fade.current.shown[named] > .998) fade.current = { lead: openAt(named, PHOTOS.length), shown: openAt(named, PHOTOS.length) };
      else frame = requestAnimationFrame(step);
      write();
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [named, reduced]);
  const stop = () => { cancelAnimationFrame(running.current); running.current = 0; };

  useLayoutEffect(() => {
    const element = frame.current;
    if (!element) return;
    const measure = () => {
      sizes.current = rollSizes(element.clientWidth, PHOTOS.length);
      element.style.setProperty("--open", `${openWidth(sizes.current)}px`);
      element.style.setProperty("--step", `${homeOf(1, sizes.current)}px`);
      setReached(Math.round(roll.current.to) + sizes.current.shown);
      draw();
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => { observer.disconnect(); stop(); };
  }, [draw]);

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
  const pointed = (event: PointerEvent) => photoAt(event.clientX - frame.current!.getBoundingClientRect().left, Math.round(roll.current.to), sizes.current);
  const point = (event: PointerEvent) => { const index = pointed(event); if (index !== roll.current.to) go(index); };
  const mouse = useRef(false);
  const press = (event: PointerEvent) => {
    suppressClick.current = false;
    mouse.current = event.pointerType === "mouse";
    if (mouse.current) { if (event.button === 0) point(event); return; }
    if (!event.isPrimary) return;
    drag.current = { id: event.pointerId, x: event.clientX, from: Math.round(roll.current.to), at: Math.round(roll.current.to), time: event.timeStamp, last: event.clientX, speed: 0, now: roll.current.to, moved: false };
  };
  const move = (event: PointerEvent) => {
    if (event.pointerType === "mouse") { if (!still.current) point(event); return; }
    const current = drag.current;
    if (!current || current.id !== event.pointerId) return;
    if (!current.moved) {
      if (Math.abs(event.clientX - current.x) < 7) return;
      current.moved = suppressClick.current = true;
      current.x = event.clientX;
      // Caught between two neighbors, it goes on from there.
      current.at = roll.current.at;
      frame.current!.setPointerCapture?.(event.pointerId);
      stop();
    }
    // The edge between two photos stays under the finger.
    const { count, shown } = sizes.current;
    const reach = openWidth(sizes.current) - sizes.current.slim + homeOf(1, sizes.current) * (count - shown) / (count - 1);
    const at = Math.max(0, Math.min(count - 1, current.at - (event.clientX - current.x) / reach));
    const speed = -(event.clientX - current.last) / reach * 1000 / Math.max(4, event.timeStamp - current.time);
    current.speed = current.speed * .4 + speed * .6;
    current.last = event.clientX;
    current.time = event.timeStamp;
    current.now = at;
    place(at);
  };
  const lift = (event: PointerEvent) => {
    const current = drag.current;
    if (!current || current.id !== event.pointerId) return;
    drag.current = null;
    if (!current.moved) return;
    const speed = event.type === "pointerup" && event.timeStamp - current.time < 90 ? current.speed : 0;
    const to = rollRest(current.now, speed, current.from, sizes.current.count);
    roll.current = { ...letGo(current.now, speed, to, sizes.current.count), to };
    go(to);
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
    const to = event.key === "ArrowRight" ? from + 1 : event.key === "ArrowLeft" ? from - 1 : event.key === "Home" ? 0 : event.key === "End" ? PHOTOS.length - 1 : null;
    if (to === null) return;
    event.preventDefault();
    const next = Math.max(0, Math.min(PHOTOS.length - 1, to));
    go(next);
    slides.current[next]?.focus({ preventScroll: true });
  };

  return <>
    <div ref={frame} className="photo-roll" role="group" aria-label="Photo albums. Use the arrow keys to move through them." onKeyDown={key} onClickCapture={click} onDragStart={event => event.preventDefault()}
      onPointerDown={press} onPointerMove={move} onPointerUp={lift} onPointerCancel={lift}>
      <div ref={track} className="photo-roll-track">{PHOTOS.map(({ folder, location, large, photo, across }, index) => (
        <Link key={large} className="pulse-frame" ref={node => { slides.current[index] = node; }} to={albumLink({ folder })} state={{ lead: photo }} style={{ "--index": index } as CSSProperties} draggable={false} aria-label={`${location} photos`} tabIndex={index === open ? 0 : -1}
          onClick={event => {
            // A tap on a slice opens it. A tap on the open photo opens its album.
            if (event.detail === 0 || mouse.current || Math.round(roll.current.to) === index) return;
            event.preventDefault();
            go(index);
          }}>
          {near && index < reached && <img src={failed.has(large) ? large : sizedPhoto(photo ?? large, "card")} alt="" style={{ objectPosition: `${across}% 50%` }} decoding="async" draggable={false} {...(index === start ? {} : { fetchpriority: "low" })}
            onLoad={event => { const image = event.currentTarget, show = () => { image.dataset.loaded = ""; }; if (image.decode) void image.decode().then(show, show); else show(); }} onError={() => setFailed(known => new Set(known).add(large))} />}
        </Link>
      ))}</div>
    </div>
    <div className="photo-roll-line">
      <p aria-hidden="true">{PHOTOS.map(({ large, location }, index) => <span key={large} ref={node => { names.current[index] = node; }} data-shown={index === named || undefined}>{location}</span>)}</p>
      {children}
    </div>
  </>;
}
