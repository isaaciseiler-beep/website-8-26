const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(high, value));

/** Covers drawn past the first one. Two and a half show, and one more waits. */
const REACH = 3.2;

/** The row repeats forever. This is the record at a position, however far it has rolled. */
export const crateRecord = (position: number, count: number) => ((Math.round(position) % count) + count) % count;

/** How far a record stands from the left edge, counting its nearest repeat. It changes sides out of sight. */
export const crateDistance = (index: number, position: number, count: number) => (((index - position + count / 2) % count) + count) % count - count / 2;

/** One move from where the row is to the cover it lands on. It keeps the speed it had, only ever slows down, and never passes its mark. */
export interface Glide { from: number; to: number; speed: number; time: number }

/** Speeds are in covers a second. Longer moves take a little longer, and a fast hand gets there sooner. */
export function startGlide(from: number, to: number, speed: number): Glide {
  const distance = to - from;
  const usual = clamp(0.36 + Math.abs(distance) * 0.09, 0.36, 0.72);
  const toward = speed * Math.sign(distance);
  // At three times the average speed, a slowing curve would run past the end.
  const time = toward > 0 ? clamp(2.7 * Math.abs(distance) / toward, 0.2, usual) : usual;
  const average = Math.abs(distance) / time;
  return { from, to, time, speed: Math.sign(distance) * clamp(toward, 1.9 * average, 2.9 * average) };
}

export function glideAt({ from, to, speed, time }: Glide, seconds: number): { at: number; speed: number; done: boolean } {
  const t = seconds / time;
  if (!(t < 1)) return { at: to, speed: 0, done: true };
  const pace = speed * time, distance = to - from;
  return {
    at: from + pace * t + (3 * distance - 2 * pace) * t * t + (pace - 2 * distance) * t * t * t,
    speed: (pace + 2 * (3 * distance - 2 * pace) * t + 3 * (pace - 2 * distance) * t * t) / time,
    done: false,
  };
}

/** Which cover a push ends on. Any real push moves on by at least one, a harder one by up to four, and it never turns back. */
export function crateRest(at: number, speed: number, from: number) {
  const moved = at - from;
  const way = Math.abs(speed) > 0.6 ? Math.sign(speed) : Math.abs(moved) > 0.1 ? Math.sign(moved) : 0;
  if (!way) return Math.round(from);
  const thrown = Math.round(at + clamp(speed * 0.17, -4, 4));
  // The next cover along, unless the row is as good as on one already.
  const next = way > 0 ? Math.ceil(at - 0.08) : Math.floor(at + 0.08);
  return way > 0 ? Math.max(thrown, next) : Math.min(thrown, next);
}

type WheelMove = { kind: "page" } | { kind: "hold" } | { kind: "move" | "begin"; by: number } | { kind: "release"; by: number; speed: number };
/** Reads a trackpad. It tells a hand from the momentum a Mac sends after it, picks one direction for the whole swipe, and says when to let go. */
export function createWheelReader() {
  const QUIET = 140;
  let last = -Infinity, way: "row" | "page" | null = null, coasting = false;
  let peak = 0, falling = 0, speed = 0, sizes: number[] = [];
  const begin = () => { coasting = false; peak = 0; falling = 0; speed = 0; sizes = []; };
  return {
    read(x: number, y: number, time: number): WheelMove {
      const fresh = time - last > QUIET;
      const gap = clamp(time - last, 8, 40);
      last = time;
      if (fresh) { way = null; begin(); }
      if (way !== "row") {
        const sideways = Math.abs(x) > Math.abs(y) * (way === "page" ? 2.5 : 1);
        if (!sideways || way === "page" && Math.abs(x) < 6) { way = "page"; return { kind: "page" }; }
        way = "row";
        begin();
      }
      const size = Math.abs(x);
      const before = sizes[sizes.length - 1] ?? 0;
      sizes = [...sizes.slice(-5), size];
      let first = peak === 0;
      if (coasting) {
        // Momentum only fades. Anything that grows, turns around or holds steady is a hand again.
        const steady = sizes.length > 5 && size > 3 && size >= sizes[0] * 0.96;
        if (!(size > before * 1.5 + 5 || steady || x * speed < 0 && size > 3)) return { kind: "hold" };
        begin();
        sizes = [size];
        first = true;
      }
      peak = Math.max(peak, size);
      falling = size < before ? falling + 1 : size > before ? 0 : falling;
      speed = first ? x / gap : speed * 0.6 + x / gap * 0.4;
      if (falling >= 3 && size < peak * 0.82) { coasting = true; return { kind: "release", by: x, speed }; }
      return { kind: first ? "begin" : "move", by: x };
    },
    /** The hand has stopped without a throw. */
    rest() { const pace = coasting ? 0 : speed; coasting = true; return pace; },
  };
}

/** The hairline between two covers, in pixels, the same as between the project cards and the albums. */
export const GAP = 3;

/** Every cover is the same size on one straight line, so all that changes is how far along it stands. `width` is one cover's, in pixels. */
export const sleevePose = (distance: number, width: number) => ({ visible: distance > -1.1 && distance < REACH, x: distance * (width + GAP) });
