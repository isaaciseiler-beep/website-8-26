/** The roller is one row of photos that always fills its frame. A single number says where it is: at 2 the third photo is open, at 2.5 the third and fourth share the room. */

export interface RollSizes { width: number; count: number; slim: number; gap: number }

/** The width of the open photo: whatever the slim ones leave. */
export const openWidth = ({ width, count, slim, gap }: RollSizes) => Math.max(slim, width - (count - 1) * (slim + gap));

/** Left edge, width, and how open each photo is. */
export function layoutRoll(position: number, sizes: RollSizes) {
  const { count, slim, gap } = sizes;
  const extra = openWidth(sizes) - slim;
  let x = 0;
  return Array.from({ length: count }, (_, index) => {
    const open = Math.max(0, 1 - Math.abs(position - index));
    const width = slim + open * extra;
    const slot = { x, width, open };
    x += width + gap;
    return slot;
  });
}

/** The photo at x while the roller rests on `open`, or null between two. That photo still covers x once it opens, so a still pointer never picks a second one. */
export function photoAt(x: number, open: number, sizes: RollSizes) {
  const index = layoutRoll(open, sizes).findIndex(slot => x >= slot.x && x <= slot.x + slot.width);
  return index < 0 ? null : index;
}

/** Which photo a swipe ends on. A flick always moves on by one. */
export function rollRest(position: number, speed: number, from: number, count: number) {
  const to = Math.abs(speed) > .9 ? (speed > 0 ? Math.floor(position + 1) : Math.ceil(position - 1)) : Math.abs(position - from) > .18 ? (position > from ? Math.ceil(position) : Math.floor(position)) : from;
  return Math.max(0, Math.min(count - 1, to));
}
