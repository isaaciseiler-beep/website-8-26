/** The roller is one row of photos that always fills its frame. A single number says where it is: at 2 the third photo is open, at 2.5 the third and fourth share the room. */

export interface RollSizes { width: number; count: number; slim: number; gap: number }

/** The width of the open photo: whatever the slim ones leave. */
export const openWidth = ({ width, count, slim, gap }: RollSizes) => Math.max(slim, width - (count - 1) * (slim + gap));

const smooth = (part: number) => part * part * (3 - 2 * part);

/** Where the roller should be for a pointer at x. Each photo has its own stretch of the frame, so the photo under the pointer is always the open one. It rests in the middle of a stretch and rolls between two. */
export function rollAt(x: number, { width, count }: RollSizes) {
  const at = Math.max(0, Math.min(count - 1, x / width * count - .5));
  const whole = Math.floor(at), rest = at - whole;
  return whole + smooth(Math.max(0, Math.min(1, (rest - .3) / .4)));
}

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

/** Which photo a swipe ends on. A flick always moves on by one. */
export function rollRest(position: number, speed: number, from: number, count: number) {
  const to = Math.abs(speed) > .9 ? (speed > 0 ? Math.floor(position + 1) : Math.ceil(position - 1)) : Math.abs(position - from) > .18 ? (position > from ? Math.ceil(position) : Math.floor(position)) : from;
  return Math.max(0, Math.min(count - 1, to));
}
