import { openAt } from "./photoFade";

/** One row of photos that always fills its frame. One is open and the rest are slices. Everything is drawn from a single number, the place in the row: 3 is the fourth photo open, and 3.5 is halfway from it to the next. */

/** `shown` is how many fit in the frame at once. On a phone that is fewer than there are, and the row drifts along as it moves. */
export interface RollSizes { width: number; count: number; shown: number; slim: number; gap: number }

/** Slices take a third of the frame. With room for every photo they share it out, and otherwise as many show as can still be made out. */
export function rollSizes(width: number, count: number): RollSizes {
  const gap = 2, room = width / 3;
  if (width >= 640) return { width, count, shown: count, gap, slim: Math.min(24, room / (count - 1) - gap) };
  return { width, count, gap, slim: 13, shown: Math.min(count, 1 + Math.floor(room / (13 + gap))) };
}

/** The width of the open photo: whatever the slim ones leave. */
export const openWidth = ({ width, shown, slim, gap }: RollSizes) => Math.max(slim, width - (shown - 1) * (slim + gap));

/** The first photo in view while the row rests on `open`. Always a whole one, so no part of another shows at the edge. */
const firstSeen = (open: number, { count, shown }: RollSizes) => Math.round(open / Math.max(1, count - 1) * (count - shown));

/** How far the row has drifted to the left: not at all at the first photo, and all the way at the last. */
export const driftOf = (open: number[], sizes: RollSizes) => open.reduce((sum, share, index) => sum + share * firstSeen(index, sizes), 0) * (sizes.slim + sizes.gap);

/** Where a photo lies when it is open. It never leaves this place: closed, it shows whichever of its own edges is there. */
export const homeOf = (index: number, { slim, gap }: RollSizes) => index * (slim + gap);

/** Left edge and width of each photo's window. */
export function layoutRoll(open: number[], sizes: RollSizes) {
  const { slim, gap } = sizes;
  const extra = openWidth(sizes) - slim;
  let x = 0;
  return open.map(share => {
    const slot = { x, width: slim + share * extra };
    x += slot.width + gap;
    return slot;
  });
}

/** The place in the row, how fast it is going, and how open each photo is. */
export interface RollMotion { at: number; speed: number; open: number[] }
/** The place eases to where it is going, critically damped, and the photos ease after the place. So the row leaves as gently as it lands, never overshoots, and turns around without a jolt. One photo along, only two trade room. Crossing many, each has time to open only a little, so a low swell runs across the row instead of every photo flashing by. Lands in about 0.7 seconds. */
export const RATE = 13;
export function glide({ at, speed, open }: RollMotion, to: number, seconds: number): RollMotion {
  const decay = Math.exp(-RATE * seconds);
  const push = speed + RATE * (at - to);
  const next = to + (at - to + push * seconds) * decay;
  const target = openAt(next, open.length);
  return { at: next, speed: (speed - RATE * push * seconds) * decay, open: open.map((share, index) => target[index] + (share - target[index]) * decay) };
}

/** Lets go of the row between two photos without a hitch: it carries on at the speed the finger had, and no faster than it can stop. */
export function letGo(position: number, speed: number, to: number, count: number): RollMotion {
  const toward = Math.sign(to - position), pace = Math.max(0, speed * toward);
  const lead = Math.min(Math.abs(to - position), pace / RATE);
  return { at: position + toward * lead, speed: toward * Math.min(pace, RATE * (Math.abs(to - position) - lead)), open: openAt(position, count) };
}

/** The photo for a pointer at x. The frame is split into as many equal parts as there are photos, and wherever the pointer is in a part, that photo covers it once open. A pointer has to go a little past an edge to leave the part it is in, so a hand resting on one doesn't flicker. */
const HOLD = .08;
export function photoAt(x: number, current: number, { width, count }: RollSizes) {
  const at = x / width * count;
  if (at > current - HOLD && at < current + 1 + HOLD) return current;
  return Math.max(0, Math.min(count - 1, Math.floor(at)));
}

/** How much of each name shows. It follows the photos, so the name is never behind the one that is open. Only the two widest are named, however many are still closing, and together they always make one whole name. */
export function nameShares(open: number[]) {
  const [first, second, third = 0] = [...open].sort((a, b) => b - a);
  const whole = first + second - 2 * third;
  if (whole < 1e-6) { const lead = open.indexOf(first); return open.map((_, index) => index === lead ? 1 : 0); }
  return open.map(share => Math.max(0, share - third) / whole);
}

/** Which photo a swipe ends on. A flick always moves on by one. */
export function rollRest(position: number, speed: number, from: number, count: number) {
  const to = Math.abs(speed) > .9 ? (speed > 0 ? Math.floor(position + 1) : Math.ceil(position - 1)) : Math.abs(position - from) > .18 ? (position > from ? Math.ceil(position) : Math.floor(position)) : from;
  return Math.max(0, Math.min(count - 1, to));
}
