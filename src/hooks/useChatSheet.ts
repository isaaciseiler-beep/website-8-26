import { type RefObject, useEffect, useLayoutEffect, useRef } from "react";
import { EDGE } from "@/lib/edgeSwipe";
import { frameTime, spring } from "@/lib/spring";

/** How quickly the chat comes in and goes out. */
const PULL = 14;
/** A finger has to go this far before it means anything. */
const SLOP = 6;
/** Dragged down this far while typing, the keyboard goes away. */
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
  /** It has gone all the way out. */
  onAway: () => void;
}

/**
 * On a phone, the chat is one sheet over the whole page. It comes in from the left, goes back out there, and follows a finger that pushes it.
 * Everything is one spring that keeps its speed, so it can be caught or turned around anywhere on the way.
 */
export function useChatSheet(sheet: RefObject<HTMLElement>, options: Sheet) {
  const { phone, open, still } = options;
  const live = useRef(options);
  live.current = options;
  /** How far out to the left it is, and how fast it is going that way. */
  const now = useRef({ at: 0, speed: 0 });
  const frame = useRef(0);
  const last = useRef(0);
  const first = useRef(true);
  const fade = useRef<Animation | null>(null);

  const width = () => sheet.current?.offsetWidth ?? 0;
  const draw = () => {
    const element = sheet.current;
    if (!element) return;
    const { at } = now.current;
    const away = at >= width() - .5 && !live.current.open;
    element.style.transform = at > 0 ? `translate3d(${(-at).toFixed(2)}px, 0, 0)` : "";
    element.style.visibility = away ? "hidden" : "";
  };
  const stop = () => { cancelAnimationFrame(frame.current); frame.current = 0; };
  const step = (time: number) => {
    const rest = live.current.open ? 0 : width();
    const left = spring({ at: now.current.at - rest, speed: now.current.speed }, frameTime(time, last.current), PULL);
    last.current = time;
    const there = Math.abs(left.at) < .4 && Math.abs(left.speed) < 12;
    // It never comes past the edge of the screen.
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
    const place = () => { now.current = { at: open ? 0 : width(), speed: 0 }; draw(); if (!open) live.current.onAway(); };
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
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(() => { if (!frame.current && !live.current.open && !live.current.still) { now.current = { at: width(), speed: 0 }; draw(); } });
    observer?.observe(element);

    let touch: { id: number; x: number; y: number; from: number; does: "" | "push" | "scroll" | "nothing"; trail: { x: number; time: number }[] } | null = null;
    const typing = () => { const field = document.activeElement; return field instanceof HTMLElement && field.matches("textarea") && box.contains(field) ? field : null; };
    /** The part under the finger that can scroll by itself. */
    const scrolls = (target: EventTarget | null) => {
      const part = (target as Element | null)?.closest?.<HTMLElement>(".ask-thread-scroll, textarea");
      return part && part.scrollHeight > part.clientHeight + 1 ? part : null;
    };
    const shown = () => live.current.open || now.current.at < width() - 1;
    const start = (event: TouchEvent) => {
      if (event.touches.length > 1) { if (touch?.does === "push") end(event); touch = null; return; }
      if (!shown()) return;
      const { identifier: id, clientX: x, clientY: y } = event.touches[0];
      // On its way out it no longer takes touches itself, but a finger on it still catches it.
      if (!box.contains(event.target as Node) && (live.current.open || x > width() - now.current.at)) return;
      touch = { id, x, y, from: now.current.at, does: "", trail: [{ x, time: event.timeStamp }] };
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
        const steep = Math.abs(down) > Math.abs(across);
        // A chart or a photo that is dragged sideways keeps the finger.
        const held = Boolean((event.target as Element).closest?.("[data-held]"));
        if (!steep && !held && (across < 0 || now.current.at > 0)) { touch.does = "push"; touch.x = finger.clientX; stop(); }
        else touch.does = steep && scrolls(event.target) ? "scroll" : "nothing";
      }
      // The browser takes Back only from a movement nobody else has claimed.
      const back = touch.does === "nothing" && touch.x < EDGE && across > Math.abs(down);
      if (touch.does !== "scroll" && !back && event.cancelable) event.preventDefault();
      if (touch.does === "push") {
        touch.trail = [...touch.trail.filter(({ time }) => event.timeStamp - time < 90), { x: finger.clientX, time: event.timeStamp }];
        now.current = { at: Math.max(0, touch.from + touch.x - finger.clientX), speed: 0 };
        draw();
      } else if (down > LOWER_KEYBOARD && down > Math.abs(across) && !(event.target as Element).closest?.("textarea")) typing()?.blur();
    };
    const end = (event: TouchEvent) => {
      if (!touch) return;
      const { does, trail } = touch;
      touch = null;
      if (does === "push") {
        const [from] = trail, to = trail[trail.length - 1];
        // A finger that rested before letting go isn't throwing it.
        const speed = event.type === "touchcancel" || event.timeStamp - to.time > 60 || to.time - from.time < 8 ? 0 : (from.x - to.x) / (to.time - from.time) * 1000;
        now.current.speed = speed;
        const closes = event.type !== "touchcancel" && now.current.at + speed * CARRY > width() * .38;
        if (closes === live.current.open) { if (closes) live.current.onClose(); else live.current.onOpen(); }
      }
      if (now.current.at > 0) go();
    };
    // The page behind stays where it is.
    const wheel = (event: WheelEvent) => { if (shown() && !scrolls(event.target) && !event.ctrlKey) event.preventDefault(); };
    window.addEventListener("touchstart", start, { passive: true });
    window.addEventListener("touchmove", move, { passive: false });
    window.addEventListener("touchend", end);
    window.addEventListener("touchcancel", end);
    box.addEventListener("wheel", wheel, { passive: false });
    return () => {
      observer?.disconnect();
      window.removeEventListener("touchstart", start);
      window.removeEventListener("touchmove", move);
      window.removeEventListener("touchend", end);
      window.removeEventListener("touchcancel", end);
      box.removeEventListener("wheel", wheel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phone]);

  /** How far out it is right now. */
  return () => phone ? now.current.at : 0;
}
