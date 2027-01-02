import { type RefObject, useEffect, useLayoutEffect, useRef } from "react";
import { frameTime, type Going, spring } from "@/lib/spring";

interface Row { /** Where it sits, measured up from the end of the conversation. */ at: number; /** How far it still has to rise, and how fast it is going. */ y: number; v: number }
interface Flight { bubble: HTMLElement; copy: HTMLElement; box: Element; /** How far the copy still is from its place. */ x: Going; y: Going }
/** Where a message's words were before they were sent: their left edge from the box's, and the middle of their first line from the box's foot. */
export interface Takeoff { x: number; y: number; /** They were in plain sight there, so the bubble picks them up without a fade. */ seen?: boolean; /** They stood on the page and not in the box, in this color, so the grey comes in around them. */ bare?: string }

/** How quickly things come to rest. The conversation never overshoots. */
const PULL = 13;
/** What was just sent is a touch livelier, and settles into its place. */
const FLIGHT_PULL = 15;
const FLIGHT_GIVE = .85;
/** It rises ahead of going across, so the way there is one curve. */
const RISE_PULL = 19;
/** With little or no way up to go, it is thrown up a bit, in pixels a second, and comes down into its place. */
const TOSS = 950;
const TOSS_UNDER = 60;
/** Scrolled further up than this, someone is reading. */
const READING = 40;
/**
 * One motion for the whole conversation. Whatever changes the layout, be it a message, a label, a taller reply or a link,
 * the browser puts it in place at once, and every row then glides there from where it was seen last.
 * A change that comes mid-glide keeps the speed it already had, so several arrivals are one movement and not several hops.
 */
export function useGlide(scroller: RefObject<HTMLElement>, { on, change, still, onMove, outside }: { on: boolean; change: unknown; still: boolean; onMove: (left: number) => void; /** How far out to the left the sheet that holds it all is. */ outside: () => number }) {
  const rows = useRef(new Map<HTMLElement, Row>());
  const flights = useRef<Flight[]>([]);
  const size = useRef({ width: 0, height: 0 });
  const frame = useRef(0);
  const last = useRef(0);
  const toEnd = useRef(false);
  const takeoff = useRef<Takeoff | null>(null);
  const moved = useRef(onMove);
  moved.current = onMove;
  const sheet = useRef(outside);
  sheet.current = outside;
  const quiet = useRef(still);
  quiet.current = still;

  const place = () => {
    let left = 0;
    rows.current.forEach(({ y }, row) => { row.style.transform = y ? `translateY(${y.toFixed(2)}px)` : ""; left = y; });
    moved.current(left);
    flights.current = flights.current.filter(({ bubble, copy, box, x, y }) => {
      if (!bubble.isConnected || !x.at && !y.at) { bubble.style.visibility = ""; copy.remove(); return false; }
      const from = box.getBoundingClientRect(), to = bubble.getBoundingClientRect();
      copy.style.transform = `translate(${(to.left + sheet.current() - from.left + x.at).toFixed(2)}px, ${(to.top - from.top + y.at).toFixed(2)}px)`;
      return true;
    });
  };
  const step = (now: number) => {
    const time = frameTime(now, last.current);
    last.current = now;
    let going = false;
    rows.current.forEach(row => {
      if (!row.y && !row.v) return;
      const { at, speed } = spring({ at: row.y, speed: row.v }, time, PULL);
      row.y = at;
      row.v = speed;
      if (Math.abs(at) < .2 && Math.abs(speed) < 6) row.y = row.v = 0; else going = true;
    });
    flights.current.forEach(flight => {
      flight.x = spring(flight.x, time, FLIGHT_PULL, FLIGHT_GIVE);
      flight.y = spring(flight.y, time, RISE_PULL);
      if (Math.hypot(flight.x.at, flight.y.at) < .3 && Math.hypot(flight.x.speed, flight.y.speed) < 8) flight.x = flight.y = { at: 0, speed: 0 };
    });
    place();
    frame.current = going || flights.current.length ? requestAnimationFrame(step) : 0;
  };
  const go = () => {
    place();
    if (!frame.current) { last.current = performance.now(); frame.current = requestAnimationFrame(step); }
  };

  /** The words that were sent become the bubble: a copy starts right on top of them and moves to its place in the conversation. */
  const lift = (bubble: HTMLElement, from: Takeoff = { x: 18, y: -26 }) => {
    const box = scroller.current?.closest(".ask-box")?.querySelector(".ask-box-card");
    if (!box || !bubble.offsetHeight || quiet.current) return;
    const copy = bubble.cloneNode(true) as HTMLElement;
    copy.classList.add("ask-flying");
    copy.setAttribute("aria-hidden", "true");
    Object.assign(copy.style, { width: `${bubble.offsetWidth}px`, height: `${bubble.offsetHeight}px`, visibility: "" });
    const foot = box.getBoundingClientRect(), end = bubble.getBoundingClientRect();
    const words = bubble.querySelector<HTMLElement>("p");
    const { paddingLeft = "0", paddingTop = "0", lineHeight = "0" } = words ? getComputedStyle(words) : {};
    const x = foot.left + from.x - end.left - sheet.current() - parseFloat(paddingLeft);
    const y = foot.bottom + from.y - (end.top + (words?.offsetTop ?? 0) + parseFloat(paddingTop) + parseFloat(lineHeight) / 2);
    box.append(copy);
    if (!from.seen) copy.animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: 140, easing: "linear" });
    if (from.bare) {
      const { backgroundColor, color } = getComputedStyle(bubble);
      copy.animate?.([{ backgroundColor: "transparent", color: from.bare }, { backgroundColor, color }], { duration: 200, easing: "ease-out" });
    }
    bubble.style.visibility = "hidden";
    flights.current.push({ bubble, copy, box, x: { at: x, speed: 0 }, y: { at: y, speed: -TOSS * Math.min(1, Math.max(0, 1 - y / TOSS_UNDER)) } });
  };
  /** Whatever is still rising is simply there. */
  const land = () => { flights.current.forEach(({ bubble, copy }) => { bubble.style.visibility = ""; copy.remove(); }); flights.current = []; };

  const settle = () => {
    const element = scroller.current;
    const log = element?.firstElementChild as HTMLElement | null | undefined;
    if (!element || !log) { rows.current.clear(); size.current = { width: 0, height: 0 }; return; }
    const width = log.offsetWidth, height = log.offsetHeight;
    const first = !size.current.width;
    const jump = quiet.current || !first && Math.abs(width - size.current.width) > 1;
    const under = Math.max(0, -element.scrollTop);
    const ending = toEnd.current;
    toEnd.current = false;
    // While someone reads further up, what they are reading stays exactly where it is.
    const reading = !ending && under > READING;
    if (ending && under) element.scrollTop = 0;
    else if (reading && !first && height !== size.current.height) element.scrollTop = -(under + height - size.current.height);
    size.current = { width, height };
    const back = ending ? Math.min(under, element.clientHeight) : 0;
    const next = new Map<HTMLElement, Row>();
    let above: Row | undefined;
    for (const row of Array.from(log.children) as HTMLElement[]) {
      const inner = row.firstElementChild as HTMLElement;
      const words = inner.querySelector<HTMLElement>(":scope > :is(.ask-bubble, .ask-reply)");
      const at = height - row.offsetTop - inner.offsetTop - (words?.offsetTop ?? 0);
      const before = rows.current.get(row);
      let now: Row;
      if (jump) now = { at, y: 0, v: 0 };
      else if (before) now = { at, y: before.y + (reading ? 0 : at - before.at + back), v: before.v };
      // Its bubble is already on its way by itself.
      else if (takeoff.current && row === log.lastElementChild) now = { at, y: 0, v: 0 };
      // A new line comes up together with the one above it.
      else now = { at, y: row.hasAttribute("data-old") || reading ? 0 : above ? above.y : Math.min(at, 48), v: above?.v ?? 0 };
      next.set(row, now);
      above = now;
    }
    rows.current = next;
    if (takeoff.current) {
      const from = takeoff.current;
      takeoff.current = null;
      const bubble = log.lastElementChild?.querySelector<HTMLElement>(".ask-bubble");
      if (bubble) lift(bubble, from);
    }
    go();
  };

  const latest = useRef(settle);
  latest.current = settle;
  useLayoutEffect(() => { latest.current(); }, [change]);
  useEffect(() => {
    const log = scroller.current?.firstElementChild;
    if (!log || typeof ResizeObserver === "undefined") return;
    // Anything React didn't do: a font arriving, a missing picture, a narrower window.
    const observer = new ResizeObserver(() => { if ((log as HTMLElement).offsetHeight !== size.current.height || (log as HTMLElement).offsetWidth !== size.current.width) latest.current(); });
    observer.observe(log);
    return () => observer.disconnect();
  }, [on]);
  useEffect(() => () => { cancelAnimationFrame(frame.current); frame.current = 0; flights.current.forEach(({ copy }) => copy.remove()); }, []);

  /** The next change is the visitor's own message: the conversation returns to its end, and the bubble lifts off from where its words were. */
  const glide = (from: Takeoff | null = null) => { toEnd.current = true; takeoff.current = from; };
  return Object.assign(glide, { /** Sends a bubble that already has its place. */ lift: (bubble: HTMLElement) => { lift(bubble); go(); }, land });
}
