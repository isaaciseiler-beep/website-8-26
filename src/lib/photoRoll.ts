/** One row of photos that always fills its frame. One is open and the rest are slices. When another opens it takes its room from whatever is open, so one strip grows and the others only close. */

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

/** A photo opening. `from` is how open each one was when it began. `left` is how much of the way remains, from 1 to 0, and `ahead` holds two more counts that run before it, which make the start soft. */
export interface Opening { to: number; from: number[]; left: number; ahead: [number, number] }
/** Sets the pace: nearly open after 0.6 seconds, with a soft start, a long finish and no bounce. */
export const RATE = 13;
/** How open each photo is. Only the one it is going to ever grows. */
export const openNow = ({ to, from, left }: Opening) => from.map((share, index) => index === to ? 1 - (1 - share) * left : share * left);
/** Starts opening a photo from wherever the row is. `pace` is how fast room was already changing hands, in whole photos a second, so a change of mind midway carries on without a stop. */
export function startOpening(from: number[], to: number, pace = 0): Opening {
  const first = Math.max(0, 1 - pace / Math.max(.05, 1 - from[to]) / RATE);
  return { to, from, left: 1, ahead: [Math.max(0, 2 * first - 1), first] };
}
/** The speed to start the next photo at: whatever is already closing goes on closing. Turning back to a photo that was closing starts softly. */
export function paceFor(opening: Opening, next: number) {
  const { to, from, left, ahead } = opening, open = openNow(opening);
  return open[next] > .001 ? 0 : (left - ahead[1]) * RATE * (1 - from[to]) * (1 - open[to]);
}
export function keepOpening(opening: Opening, seconds: number): Opening {
  const keep = Math.exp(-RATE * seconds);
  const first = opening.ahead[0] * keep;
  const second = first + (opening.ahead[1] - first) * keep;
  return { ...opening, left: second + (opening.left - second) * keep, ahead: [first, second] };
}

/** How long the pointer rests on a place before its photo opens, in milliseconds. A quick pass sets nothing off. While another is still opening it takes longer, until that one is mostly open, so they open one at a time. */
const WAIT = 80;
export const waitFor = ({ left }: Opening) => WAIT + Math.max(0, left - .25) * 270;

/** The photo for a pointer at x. The frame is split into as many equal parts as there are photos, and wherever the pointer is in a part, that photo covers it once open. A pointer has to go a little past an edge to leave the part it is in, so a hand resting on one doesn't flicker. */
const HOLD = .08;
export function photoAt(x: number, current: number, { width, count }: RollSizes) {
  const at = x / width * count;
  if (at > current - HOLD && at < current + 1 + HOLD) return current;
  return Math.max(0, Math.min(count - 1, Math.floor(at)));
}

/** Which photo a swipe ends on. A flick always moves on by one. */
export function rollRest(position: number, speed: number, from: number, count: number) {
  const to = Math.abs(speed) > .9 ? (speed > 0 ? Math.floor(position + 1) : Math.ceil(position - 1)) : Math.abs(position - from) > .18 ? (position > from ? Math.ceil(position) : Math.floor(position)) : from;
  return Math.max(0, Math.min(count - 1, to));
}
