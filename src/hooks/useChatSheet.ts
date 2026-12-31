import { type RefObject, useEffect, useLayoutEffect, useRef } from "react";
import { frameTime, spring } from "@/lib/spring";

/** How quickly the chat comes up and goes down. */
const PULL = 14;
/** A finger has to go this far before it means anything. */
const SLOP = 6;
/** Pulled down this far while typing, the keyboard goes away. */
const LOWER_KEYBOARD = 24;
/** Let go of, it lands wherever this much more of the same movement would have taken it. */
const CARRY = .18;
const FADE_MS = 220;

interface Sheet {
  /** Only a phone has one. Beside the page, the chat stays where it is. */
  phone: boolean;
  open: boolean;
  /** Less motion: it fades instead of sliding. */
  still: boolean;
  /** Set for one change that should be in place at once. */
  atOnce: { current: boolean };
  onClose: () => void;
  onOpen: () => void;
  /** It has gone all the way down. */
  onAway: () => void;
}

/**
 * On a phone, the chat is one sheet over the whole page. It comes up from behind the box, goes back down there, and follows a finger that pulls it.
 * Everything is one spring that keeps its speed, so it can be caught or turned around anywhere on the way.
 */
export function useChatSheet(sheet: RefObject<HTMLElement>, options: Sheet) {
  const { phone, open, still } = options;
  const live = useRef(options);
  live.current = options;
  /** How far down it is, and how fast it is going down. */
  const now = useRef({ at: 0, speed: 0 });
  const frame = useRef(0);
  const last = useRef(0);
  const first = useRef(true);
  const fade = useRef<Animation | null>(null);

  const height = () => sheet.current?.offsetHeight ?? 0;
  const draw = () => {
    const element = sheet.current;
    if (!element) return;
    const { at } = now.current;
    const away = at >= height() - .5 && !live.current.open;
    element.style.transform = at > 0 ? `translate3d(0, ${at.toFixed(2)}px, 0)` : "";
    element.style.visibility = away ? "hidden" : "";
  };
  const stop = () => { cancelAnimationFrame(frame.current); frame.current = 0; };
  const step = (time: number) => {
    const rest = live.current.open ? 0 : height();
    const left = spring({ at: now.current.at - rest, speed: now.current.speed }, frameTime(time, last.current), PULL);
    last.current = time;
    const there = Math.abs(left.at) < .4 && Math.abs(left.speed) < 12;
    // It never lifts off the foot of the screen.
    now.current = there ? { at: rest, speed: 0 } : { at: Math.max(0, left.at + rest), speed: left.speed };
    draw();
    frame.current = there ? 0 : requestAnimationFrame(step);
    if (there && rest) live.current.onAway();
  };
  const go = () => {
    if (frame.current) return;
    last.current = performance.now();
    frame.current = requestAnimationFrame(step);
  };

  useLayoutEffect(() => {
    const element = sheet.current;
    if (!element) return;
    const settled = first.current || live.current.atOnce.current;
    first.current = false;
    live.current.atOnce.current = false;
    fade.current?.cancel();
    fade.current = null;
    if (!phone) { stop(); now.current = { at: 0, speed: 0 }; element.style.transform = element.style.visibility = ""; return; }
    if (!settled && !still) { draw(); go(); return; }
    stop();
    const place = () => { now.current = { at: open ? 0 : height(), speed: 0 }; draw(); if (!open) live.current.onAway(); };
    if (settled || !element.animate) { place(); return; }
    if (open) place();
    const fading = fade.current = element.animate([{ opacity: open ? 0 : 1 }, { opacity: open ? 1 : 0 }], { duration: FADE_MS, easing: "linear" });
    if (!open) fading.onfinish = place;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phone, open]);
  useEffect(() => stop, []);

  useEffect(() => {
    const element = sheet.current;
    const box = element?.parentElement;
    if (!phone || !element || !box) return;
    // Turned or resized while it is away, it stays away.
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(() => { if (!frame.current && !live.current.open && !live.current.still) { now.current = { at: height(), speed: 0 }; draw(); } });
    observer?.observe(element);

    let touch: { id: number; x: number; y: number; from: number; does: "" | "pull" | "scroll" | "nothing"; trail: { y: number; time: number }[] } | null = null;
    const typing = () => { const field = document.activeElement; return field instanceof HTMLElement && field.matches("textarea") && box.contains(field) ? field : null; };
    /** The part under the finger that can scroll by itself. */
    const scrolls = (target: EventTarget | null) => {
      const part = (target as Element | null)?.closest?.<HTMLElement>(".ask-thread-scroll, textarea");
      return part && part.scrollHeight > part.clientHeight + 1 ? part : null;
    };
    /** Newest last, so the conversation counts up from its end and its top is as far below zero as it goes. */
    const atTop = (part: HTMLElement) => part.matches("textarea") ? false : -part.scrollTop >= part.scrollHeight - part.clientHeight - 1;
    const shown = () => live.current.open || now.current.at < height() - 1;
    const start = (event: TouchEvent) => {
      if (event.touches.length > 1) { if (touch?.does === "pull") end(event); touch = null; return; }
      if (!shown()) return;
      const { identifier: id, clientX: x, clientY: y } = event.touches[0];
      touch = { id, x, y, from: now.current.at, does: "", trail: [{ y, time: event.timeStamp }] };
      // A finger on it stops it where it is.
      if (frame.current && !(event.target as Element).closest?.("button, a")) { stop(); now.current.speed = 0; }
    };
    const move = (event: TouchEvent) => {
      if (!touch) return;
      const finger = [...event.touches].find(({ identifier }) => identifier === touch!.id);
      if (!finger) return;
      const across = finger.clientX - touch.x, down = finger.clientY - touch.y;
      if (!touch.does) {
        if (Math.max(Math.abs(across), Math.abs(down)) < SLOP) return;
        const part = scrolls(event.target);
        const steep = Math.abs(down) > Math.abs(across);
        const midway = now.current.at > 0;
        if (steep && (midway || down > 0 && !typing() && (!part || atTop(part)))) { touch.does = "pull"; touch.y = finger.clientY; stop(); }
        else touch.does = steep && part ? "scroll" : "nothing";
      }
      if (touch.does !== "scroll" && event.cancelable) event.preventDefault();
      if (touch.does === "pull") {
        touch.trail = [...touch.trail.filter(({ time }) => event.timeStamp - time < 90), { y: finger.clientY, time: event.timeStamp }];
        now.current = { at: Math.max(0, touch.from + finger.clientY - touch.y), speed: 0 };
        draw();
      } else if (down > LOWER_KEYBOARD && down > Math.abs(across) && !(event.target as Element).closest?.("textarea")) typing()?.blur();
    };
    const end = (event: TouchEvent) => {
      if (!touch) return;
      const { does, trail } = touch;
      touch = null;
      if (does === "pull") {
        const [from] = trail, to = trail[trail.length - 1];
        // A finger that rested before letting go isn't throwing it.
        const speed = event.type === "touchcancel" || event.timeStamp - to.time > 60 || to.time - from.time < 8 ? 0 : (to.y - from.y) / (to.time - from.time) * 1000;
        now.current.speed = speed;
        const closes = event.type !== "touchcancel" && now.current.at + speed * CARRY > height() * .38;
        if (closes === live.current.open) { if (closes) live.current.onClose(); else live.current.onOpen(); }
      }
      if (now.current.at > 0) go();
    };
    // The page behind stays where it is.
    const wheel = (event: WheelEvent) => { if (shown() && !scrolls(event.target) && !event.ctrlKey) event.preventDefault(); };
    box.addEventListener("touchstart", start, { passive: true });
    box.addEventListener("touchmove", move, { passive: false });
    box.addEventListener("touchend", end);
    box.addEventListener("touchcancel", end);
    box.addEventListener("wheel", wheel, { passive: false });
    return () => {
      observer?.disconnect();
      box.removeEventListener("touchstart", start);
      box.removeEventListener("touchmove", move);
      box.removeEventListener("touchend", end);
      box.removeEventListener("touchcancel", end);
      box.removeEventListener("wheel", wheel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phone]);

  /** How far down it is right now. */
  return () => phone ? now.current.at : 0;
}
