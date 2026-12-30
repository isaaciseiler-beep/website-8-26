const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(high, value));

/** Covers drawn on either side of the middle one. The row is never more than three across. */
const REACH = 3;

/** The row repeats forever. This is the record at a position, however far it has rolled. */
export const crateRecord = (position: number, count: number) => ((Math.round(position) % count) + count) % count;

/** How far a record stands from the front, counting its nearest repeat. It changes sides out of sight. */
export const crateDistance = (index: number, position: number, count: number) => (((index - position + count / 2) % count) + count) % count - count / 2;

export interface Travel { at: number; speed: number }
/** A hand moves the row directly. Coming to rest is slower, with the faintest give before it is still. */
const HELD = { pull: 3600, drag: 120 };
const RESTING = { pull: 80, drag: 16 };
const STEP = 1 / 240;

/** Moves the row like something with weight: a spring that keeps its speed when it is let go. */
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

/** The hairline between two covers, in pixels, the same as between the project cards and the albums. */
export const GAP = 3;

/** Every cover is the same size on one straight line, so all that changes is how far along it stands. `width` is one cover's, in pixels. */
export const sleevePose = (distance: number, width: number) => ({ visible: Math.abs(distance) < REACH, x: distance * (width + GAP) });
