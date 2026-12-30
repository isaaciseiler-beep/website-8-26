/** One row of photos that always fills its frame. One is open and the rest are slices. When another opens, it takes its room straight from the open one, and nothing between them opens on the way. */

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

/** How far the row has drifted to the left: not at all at the first photo, and all the way at the last. */
export const driftOf = (open: number[], { count, shown, slim, gap }: RollSizes) => open.reduce((sum, share, index) => sum + share * index, 0) / Math.max(1, count - 1) * (count - shown) * (slim + gap);

/** Where a photo lies when it is open. It never leaves this place: closed, it shows whichever of its own edges is there. */
export const homeOf = (index: number, { slim, gap }: RollSizes) => index * (slim + gap);

/** How open each photo is when the row rests on one, or a finger holds it between two. Always one photo's worth in all. */
export const openAt = (position: number, count: number) => Array.from({ length: count }, (_, index) => Math.max(0, 1 - Math.abs(position - index)));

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

/** Critically damped: it leaves gently, lands softly, never overshoots, and keeps its speed when it is sent elsewhere midway. Lands in about 0.8 seconds. */
const RATE = 7.5;
export function ease(value: number, speed: number, target: number, seconds: number) {
  const offset = value - target;
  const push = speed + RATE * offset;
  const decay = Math.exp(-RATE * seconds);
  return { value: target + (offset + push * seconds) * decay, speed: (speed - RATE * push * seconds) * decay };
}

/** The photo at x while the row rests on `open`, or null between two. That photo still covers x once it opens, so a still pointer never picks a second one. */
export function photoAt(x: number, open: number, sizes: RollSizes) {
  const shares = openAt(open, sizes.count);
  const at = x + driftOf(shares, sizes);
  const index = layoutRoll(shares, sizes).findIndex(slot => at >= slot.x && at <= slot.x + slot.width);
  return index < 0 ? null : index;
}

/** Which photo a swipe ends on. A flick always moves on by one. */
export function rollRest(position: number, speed: number, from: number, count: number) {
  const to = Math.abs(speed) > .9 ? (speed > 0 ? Math.floor(position + 1) : Math.ceil(position - 1)) : Math.abs(position - from) > .18 ? (position > from ? Math.ceil(position) : Math.floor(position)) : from;
  return Math.max(0, Math.min(count - 1, to));
}
