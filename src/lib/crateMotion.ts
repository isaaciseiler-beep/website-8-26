const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(high, value));

/** Sleeves in sight: the front one and six behind it. The next is already as dark as the page. */
const DEPTH = 7;

/** The stack repeats forever. This is the record at a position, however far it has rolled. */
export const crateRecord = (position: number, count: number) => ((Math.round(position) % count) + count) % count;

/** How far a record stands behind the front, counting its nearest repeat. One that has left rejoins at the back, out of sight. */
export const crateDistance = (index: number, position: number, count: number) => (((index - position + 1) % count) + count) % count - 1;

export interface Travel { at: number; speed: number }
/** Following a hand is tight and never rebounds. Coming to rest is slower, and gives a little before it is still. */
const HELD = { pull: 900, drag: 60 };
const RESTING = { pull: 78, drag: 14.4 };
const STEP = 1 / 240;

/** Moves the stack like something with weight: a spring that keeps its speed when it is let go. */
export function crateTravel({ at, speed }: Travel, target: number, seconds: number, held: boolean): Travel {
  const { pull, drag } = held ? HELD : RESTING;
  for (let left = seconds; left > 1e-6; left -= STEP) {
    const step = Math.min(STEP, left);
    speed += ((target - at) * pull - speed * drag) * step;
    at += speed * step;
  }
  return Math.abs(target - at) < 0.0008 && Math.abs(speed) < 0.01 ? { at: target, speed: 0 } : { at, speed };
}

/** Where a throw comes to rest: always at least the nearest record, never more than four away. */
export const crateRest = (at: number, speed: number) => Math.round(at + clamp(speed * 0.24, -4, 4));

/**
 * Where a sleeve stands, `distance` places behind the front. Lengths assume a sleeve 400 units wide.
 * Sleeves only ever move and change size evenly, so no cover is tilted, bent or stretched.
 */
export function sleevePose(distance: number) {
  if (distance < 0) {
    // The front one sinks below the floor, like a record filed away, and uncovers the next.
    return { visible: distance > -1, y: -404 * distance, scale: 1, dim: 0 };
  }
  // Each step back is a little shorter than the last, as it would be to the eye.
  const rise = 36 * (1 - 0.83 ** distance) / (1 - 0.83);
  return { visible: distance < DEPTH, y: -rise, scale: 0.94 ** distance, dim: 1 - clamp(1 - distance / DEPTH, 0, 1) ** 1.45 };
}
