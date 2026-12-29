import { type KeyboardEvent, type MouseEvent, type PointerEvent, useCallback, useEffect, useRef, useState } from "react";
import { useMotionPreference } from "@/hooks/useMotionPreference";
import { CRATE_DRIFT, crateDistance, crateEase, crateRecord, sleevePose } from "@/lib/crateMotion";
import { musicAlbums } from "@/lib/musicAlbums";
import "./crate.css";

const COUNT = musicAlbums.length;
const artwork = (image: string) => `/music-artwork/${image.split("/").pop()}`;

interface CrateProps {
  /** Rests the stack while something covers it. */
  disabled?: boolean;
  /** Part of a longer page: up-and-down scrolling moves past it, and sideways movement flips. */
  inline?: boolean;
  /** Told which record is in front, by its place in `musicAlbums`. */
  onFront?: (index: number) => void;
}

/** An endless stack of record sleeves. It rolls slowly by itself, and rests while someone uses it. It is always silent. */
export default function Crate({ disabled = false, inline = false, onFront }: CrateProps) {
  const reduced = useMotionPreference();
  const crate = useRef<HTMLDivElement>(null);
  const caption = useRef<HTMLDivElement>(null);
  const sleeves = useRef<(HTMLAnchorElement | null)[]>([]);
  const position = useRef(0);
  const target = useRef(0);
  const wake = useRef(() => {});
  const drag = useRef<{ id: number; start: number; at: number; sideways: boolean; last: number; moved: boolean } | null>(null);
  const suppressClick = useRef(false);
  const [front, setFront] = useState(0);
  // Pointing at the stack, focusing it, or touching it holds it still.
  const held = useRef(false);
  const [resting, setResting] = useState(false);
  const resume = useRef<ReturnType<typeof setTimeout>>();

  const flipTo = useCallback((stop: number) => { target.current = Math.round(stop); wake.current(); }, []);
  /** Flips to a record the short way round. */
  const flipToRecord = (index: number) => {
    const behind = crateDistance(index, Math.round(target.current), COUNT);
    flipTo(Math.round(target.current) + (behind > COUNT / 2 ? behind - COUNT : behind));
  };
  const nudge = useCallback((amount: number) => {
    target.current += amount;
    wake.current();
  }, []);
  /** Lets go of the stack, leaning toward the way it was moving. */
  const settle = useCallback((direction: number) => flipTo(target.current + Math.sign(direction) * 0.3), [flipTo]);
  const hold = useCallback(() => {
    clearTimeout(resume.current);
    if (held.current) return;
    held.current = true;
    setResting(true);
    if (!drag.current) settle(0);
  }, [settle]);
  const letGo = useCallback((delay: number) => {
    clearTimeout(resume.current);
    resume.current = setTimeout(() => {
      const element = crate.current;
      if (drag.current || element?.matches(":hover") && matchMedia("(hover: hover)").matches || element?.contains(document.activeElement) && document.activeElement?.matches(":focus-visible")) return;
      held.current = false;
      setResting(false);
      wake.current();
    }, delay);
  }, []);
  useEffect(() => () => clearTimeout(resume.current), []);

  useEffect(() => {
    const element = crate.current;
    if (!element) return;
    let frame = 0;
    let previous = 0;
    let unit = 1;
    let pace = 0;
    let onScreen = false;
    const draw = (time: number) => {
      frame = 0;
      const seconds = previous ? Math.min(time - previous, 40) / 1000 : 0.016;
      previous = time;
      const drifting = onScreen && !reduced && !disabled && !held.current;
      pace = drifting ? pace + (1 - pace) * (1 - Math.exp(-seconds * 2)) : 0;
      target.current += CRATE_DRIFT * pace * seconds;
      position.current = reduced ? target.current : crateEase(position.current, target.current, seconds, drag.current?.moved ? 24 : 7);
      const at = position.current;
      const nearest = Math.round(at);
      setFront(crateRecord(at, COUNT));
      sleeves.current.forEach((sleeve, index) => {
        if (!sleeve) return;
        const pose = sleevePose(crateDistance(index, at, COUNT));
        sleeve.style.visibility = pose.visible ? "visible" : "hidden";
        if (!pose.visible) return;
        sleeve.style.opacity = String(pose.opacity);
        sleeve.style.transform = `translate3d(0, ${pose.y * unit}px, ${pose.z * unit}px) rotateX(${pose.tilt}deg)`;
      });
      if (caption.current) caption.current.style.opacity = String(Math.max(0, 1 - Math.max(0, Math.abs(at - nearest) - 0.06) / 0.3));
      if (drifting || at !== target.current) schedule(); else previous = 0;
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(draw); };
    wake.current = schedule;
    const measure = () => { unit = (sleeves.current[0]?.offsetWidth || 400) / 400; schedule(); };
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    measure();
    const sight = new IntersectionObserver(([entry]) => { onScreen = entry.isIntersecting; previous = 0; schedule(); });
    sight.observe(element);
    return () => { observer.disconnect(); sight.disconnect(); cancelAnimationFrame(frame); wake.current = () => {}; };
  }, [reduced, disabled]);

  useEffect(() => { onFront?.(front); }, [front, onFront]);

  // The keyboard follows the front sleeve.
  useEffect(() => {
    const focused = document.activeElement;
    if (focused?.classList.contains("crate-sleeve") && crate.current?.contains(focused)) sleeves.current[front]?.focus({ preventScroll: true });
  }, [front]);

  useEffect(() => {
    if (!disabled) return;
    drag.current = null;
    settle(0);
  }, [disabled, settle]);

  useEffect(() => {
    const element = crate.current;
    if (!element) return;
    let release: ReturnType<typeof setTimeout> | undefined;
    const wheel = (event: WheelEvent) => {
      const sideways = Math.abs(event.deltaX) > Math.abs(event.deltaY);
      if (event.ctrlKey || event.metaKey || inline && !sideways) return;
      event.preventDefault();
      if (disabled) return;
      hold();
      const delta = (sideways ? event.deltaX : event.deltaY) * (event.deltaMode === 1 ? 24 : event.deltaMode === 2 ? 400 : 1);
      nudge(Math.max(-160, Math.min(160, delta)) / 420);
      clearTimeout(release);
      release = setTimeout(() => { settle(0); letGo(1800); }, 170);
    };
    element.addEventListener("wheel", wheel, { passive: false });
    return () => { element.removeEventListener("wheel", wheel); clearTimeout(release); };
  }, [disabled, inline, hold, letGo, nudge, settle]);

  const startDrag = (event: PointerEvent<HTMLElement>) => {
    suppressClick.current = false;
    if (disabled || !event.isPrimary || event.pointerType === "mouse" && event.button !== 0) return;
    // On a longer page a finger moving up or down is scrolling, so it flips sideways. A mouse pulls sleeves down.
    const sideways = inline && event.pointerType !== "mouse";
    const at = sideways ? event.clientX : event.clientY;
    drag.current = { id: event.pointerId, start: at, at, sideways, last: 0, moved: false };
    hold();
  };
  const moveDrag = (event: PointerEvent<HTMLElement>) => {
    const current = drag.current;
    if (!current || current.id !== event.pointerId) return;
    const at = current.sideways ? event.clientX : event.clientY;
    if (!current.moved) {
      if (Math.abs(at - current.start) < 6) return;
      current.moved = true;
      suppressClick.current = true;
      event.currentTarget.setPointerCapture?.(event.pointerId);
    }
    const distance = (current.sideways ? -1 : 1) * (at - current.at);
    current.at = at;
    if (distance) current.last = distance;
    nudge(distance / ((sleeves.current[0]?.offsetWidth || 400) * (current.sideways ? 0.4 : 0.55)));
  };
  const endDrag = (event: PointerEvent<HTMLElement>) => {
    const current = drag.current;
    if (!current || current.id !== event.pointerId) return;
    drag.current = null;
    settle(current.moved && event.type === "pointerup" ? current.last : 0);
    letGo(2500);
  };
  // Letting go of a drag must not open or pick a record.
  const guardClick = (event: MouseEvent<HTMLElement>) => {
    if (!suppressClick.current || event.detail === 0) return;
    suppressClick.current = false;
    event.preventDefault();
    event.stopPropagation();
  };
  const handleKey = (event: KeyboardEvent<HTMLElement>) => {
    if (disabled || event.altKey || event.ctrlKey || event.metaKey) return;
    const from = Math.round(target.current);
    const next = event.key === "ArrowRight" || event.key === "ArrowDown" ? from + 1
      : event.key === "ArrowLeft" || event.key === "ArrowUp" ? from - 1
        : null;
    const record = event.key === "Home" ? 0 : event.key === "End" ? COUNT - 1 : null;
    if (next === null && record === null) return;
    event.preventDefault();
    hold();
    if (next !== null) flipTo(next); else flipToRecord(record!);
  };

  const release = musicAlbums[front];
  return (
    <div ref={crate} className={`crate${inline ? " crate--inline" : ""}`} role="group" aria-label="Records. Use the arrow keys to flip through them."
      onPointerEnter={event => { if (event.pointerType === "mouse") hold(); }} onPointerLeave={() => letGo(400)}
      onFocus={event => { if (event.target.matches(":focus-visible")) hold(); }} onBlur={() => letGo(400)}
      onKeyDown={handleKey} onClickCapture={guardClick} onDragStart={event => event.preventDefault()}
      onPointerDown={startDrag} onPointerMove={moveDrag} onPointerUp={endDrag} onPointerCancel={endDrag} onLostPointerCapture={endDrag}>
      <div className="crate-view">
        <div className="crate-rig">
          {musicAlbums.map((album, index) => (
            <a key={album.image} ref={node => { sleeves.current[index] = node; }} className="crate-sleeve" href={album.spotifyUrl} target="_blank" rel="noreferrer"
              tabIndex={index === front ? 0 : -1} aria-hidden={index !== front || undefined} aria-label={`${album.album} by ${album.artist}, on Spotify`}
              onClick={event => { if (index === front) return; event.preventDefault(); if (!disabled) flipToRecord(index); }}>
              <img src={artwork(album.image)} alt="" width={400} height={400} loading={inline ? "lazy" : "eager"} decoding="async" draggable={false} />
            </a>
          ))}
        </div>
      </div>
      <div ref={caption} className="crate-caption" aria-live={resting ? "polite" : "off"}>
        <p>{release.album}</p>
        <p>{release.artist}</p>
      </div>
    </div>
  );
}
