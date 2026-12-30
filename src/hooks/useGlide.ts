import { type RefObject, useEffect, useLayoutEffect, useRef } from "react";

interface Row { /** Where it sits, measured up from the end of the conversation. */ at: number; /** How far it still has to rise, and how fast it is going. */ y: number; v: number }
interface Flight { bubble: HTMLElement; copy: HTMLElement; box: Element; start: number }
/** A sent message shows this far below the top of the box at most. The box hides the rest until it comes out. */
const TUCK = 14;

/** How quickly things come to rest. There is no overshoot at any speed. */
const PULL = 11.5;
export const FLIGHT = 460;
/** Scrolled further up than this, someone is reading. */
const READING = 40;
/** Off at once, then a long, soft arrival. */
const eased = (part: number) => 1 - (1 - part) ** 3.4;

/**
 * One motion for the whole conversation. Whatever changes the layout, be it a message, a label, a taller reply or a link,
 * the browser puts it in place at once, and every row then glides there from where it was seen last.
 * A change that comes mid-glide keeps the speed it already had, so several arrivals are one movement and not several hops.
 */
export function useGlide(scroller: RefObject<HTMLElement>, { on, change, still, onMove }: { on: boolean; change: unknown; still: boolean; onMove: (left: number) => void }) {
  const rows = useRef(new Map<HTMLElement, Row>());
  const flights = useRef<Flight[]>([]);
  const size = useRef({ width: 0, height: 0 });
  const frame = useRef(0);
  const last = useRef(0);
  const toEnd = useRef(false);
  const takeoff = useRef(false);
  const moved = useRef(onMove);
  moved.current = onMove;
  const quiet = useRef(still);
  quiet.current = still;

  const place = (now: number) => {
    let left = 0;
    rows.current.forEach(({ y }, row) => { row.style.transform = y ? `translateY(${y.toFixed(2)}px)` : ""; left = y; });
    moved.current(left);
    flights.current = flights.current.filter(({ bubble, copy, box, start }) => {
      const part = Math.min(1, (now - start) / FLIGHT);
      if (part >= 1 || !bubble.isConnected) { bubble.style.visibility = ""; copy.remove(); return false; }
      const thread = copy.parentElement!.getBoundingClientRect();
      const end = bubble.getBoundingClientRect();
      // Straight up, out from behind the box, at the place it will stay.
      const { top } = box.getBoundingClientRect();
      const y = top + 4 + (end.top - top - 4) * eased(part);
      copy.style.transform = `translate(${(end.left - thread.left).toFixed(2)}px, ${(y - thread.top).toFixed(2)}px)`;
      copy.style.clipPath = `inset(-20px -20px ${Math.max(-20, y + end.height - top - TUCK).toFixed(2)}px)`;
      return true;
    });
  };
  const step = (now: number) => {
    // A dropped frame slows the motion down for a moment. It never skips ahead.
    const time = Math.min(.034, Math.max(0, now - last.current) / 1000);
    last.current = now;
    let going = false;
    rows.current.forEach(row => {
      if (!row.y && !row.v) return;
      const push = row.v + PULL * row.y;
      const fade = Math.exp(-PULL * time);
      row.y = (row.y + push * time) * fade;
      row.v = push * fade - PULL * row.y;
      if (Math.abs(row.y) < .2 && Math.abs(row.v) < 6) row.y = row.v = 0; else going = true;
    });
    place(now);
    frame.current = going || flights.current.length ? requestAnimationFrame(step) : 0;
  };
  const go = () => {
    const now = performance.now();
    place(now);
    if (!frame.current) { last.current = now; frame.current = requestAnimationFrame(step); }
  };

  /** The bubble comes out from behind the box and rises to its place. */
  const lift = (bubble: HTMLElement) => {
    const thread = scroller.current?.parentElement;
    const box = thread?.closest(".ask-box")?.querySelector(".ask-box-card");
    if (!thread || !box || !bubble.offsetHeight || quiet.current) return;
    const copy = bubble.cloneNode(true) as HTMLElement;
    copy.classList.add("ask-flying");
    copy.setAttribute("aria-hidden", "true");
    Object.assign(copy.style, { width: `${bubble.offsetWidth}px`, height: `${bubble.offsetHeight}px`, visibility: "" });
    thread.append(copy);
    bubble.style.visibility = "hidden";
    flights.current.push({ bubble, copy, box, start: performance.now() });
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
      // A new line comes up together with the one above it.
      else now = { at, y: row.hasAttribute("data-old") || reading ? 0 : above ? above.y : Math.min(at, 48), v: above?.v ?? 0 };
      next.set(row, now);
      above = now;
    }
    rows.current = next;
    if (takeoff.current) {
      takeoff.current = false;
      const bubble = log.lastElementChild?.querySelector<HTMLElement>(".ask-bubble");
      if (bubble) lift(bubble);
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

  /** The next change is the visitor's own message: the conversation returns to its end, and the bubble lifts out of the box. */
  const glide = (sent = false) => { toEnd.current = true; takeoff.current = sent; };
  return Object.assign(glide, { /** Sends a bubble that already has its place. */ lift: (bubble: HTMLElement) => { lift(bubble); go(); }, land });
}
