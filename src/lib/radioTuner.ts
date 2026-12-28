/** Dial position is measured in stations: 3 is on station three, 3.5 is halfway to the next. */
export const clampStation = (index: number, count: number) => Math.max(0, Math.min(count - 1, index));

/** 0 is a clear signal, 1 is nothing but static. A small dead zone keeps a tuned station clean. */
export function signalLoss(position: number) {
  const distance = Math.abs(position - Math.round(position));
  const t = Math.max(0, Math.min(1, (distance - 0.03) / 0.3));
  return t * t * (3 - 2 * t);
}

/** Let go of the dial and it falls into a station, leaning the way it was last turned. */
export const nearestStation = (position: number, direction: number, count: number) =>
  clampStation(Math.round(position + Math.sign(direction) * 0.2), count);

/** Exponential approach, independent of frame rate. */
export const easeToward = (position: number, target: number, seconds: number, rate: number) => {
  const next = position + (target - position) * (1 - Math.exp(-seconds * rate));
  return Math.abs(target - next) < 0.002 ? target : next;
};

/** Every album broadcasts one megahertz above the last, starting at 88.1. */
export const stationFrequency = (position: number) => 88.1 + position;

// The printed scale runs from 88 to 108 MHz.
const DIAL_START = 88;
const DIAL_SPAN = 20;

/** Where a position sits along the printed FM scale, as a percentage of its width. */
export const dialPercent = (position: number) => (stationFrequency(position) - DIAL_START) / DIAL_SPAN * 100;

/** The station closest to a point on the printed scale. */
export const stationAtPercent = (percent: number, count: number) =>
  clampStation(Math.round(percent / 100 * DIAL_SPAN + DIAL_START - stationFrequency(0)), count);
