const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(high, value));

/** Sleeves drawn on either side of the front one, enough to pass the edge of a wide window. */
const REACH = 5;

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

/** A side sleeve is this much of the front one, and this far from its neighbour. Both are shares of the front sleeve's width. */
const SIDE = 0.68;
const GAP = 0.045;
/** From one resting place to the next. A hand that moves this far moves the row by one record. */
export const PITCH = (1 + SIDE) / 2 + GAP;

/**
 * Where a sleeve stands, `distance` places from the front: left is negative. Offsets are shares of the front sleeve's width.
 * Sleeves only move and change size evenly, so no cover is tilted or stretched, and the space between any two never changes.
 */
export function sleevePose(distance: number) {
  const away = Math.abs(distance);
  const step = Math.min(1, away);
  const turn = step * step * (3 - 2 * step);
  return {
    visible: away < REACH,
    x: Math.sign(distance) * ((SIDE + GAP) * away + (PITCH - SIDE - GAP) * turn),
    scale: 1 - (1 - SIDE) * turn,
    dim: 0.5 * turn + 0.14 * Math.min(2, Math.max(0, away - 1)),
  };
}
