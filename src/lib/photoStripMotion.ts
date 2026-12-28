// The strip is one row of photos laid edge to edge. Every photo's left edge is the
// sum of the widths before it, so no combination of openings can leave a gap.

export type StripSizes = { step: number; open: number; count: number };
export type StripSlot = { index: number; order: number; x: number; openness: number };

const RATE = 9.5; // settles in roughly 650ms

/** Critically damped spring: no overshoot, keeps its speed when the target changes, and exact at any frame rate. */
export const spring = (value: number, velocity: number, target: number, dt: number) => {
  const offset = value - target;
  const push = velocity + RATE * offset;
  const decay = Math.exp(-RATE * dt);
  return { value: target + (offset + push * dt) * decay, velocity: (velocity - RATE * push * dt) * decay };
};

/** The ribbon repeats forever. This is the repeat of a photo that sits closest to the center. */
export const nearestSlot = (index: number, position: number, { step, count }: StripSizes) =>
  index + count * Math.round((position / step - 0.5 - index) / count);

/** The strip position that centers a slot once it is fully open, or fully closed. */
export const openAim = (slot: number, { step, open }: StripSizes) => slot * step + open / 2;
export const closedAim = (slot: number, { step }: StripSizes) => slot * step + step / 2;

/** Left edges relative to the center of the frame, ordered from left to right. */
export const layoutStrip = (position: number, sizes: StripSizes, opennessOf: (index: number) => number): StripSlot[] => {
  const { step, open, count } = sizes;
  const slots = Array.from({ length: count }, (_, index) => ({ index, slot: nearestSlot(index, position, sizes) }))
    .sort((a, b) => a.slot - b.slot);
  let grown = 0;
  return slots.map(({ index, slot }, order) => {
    const openness = opennessOf(index);
    const x = slot * step + grown - position;
    grown += openness * (open - step);
    return { index, order, x, openness };
  });
};
