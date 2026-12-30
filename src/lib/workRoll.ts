/** The arithmetic behind the roll of projects on `/work`. Positions are in projects: 0 is the first, 1 the second, and so on around. */

/** How far past a project a scroll must go before the roll carries on to the next one. */
const COMMIT = 0.14;

/** Radians between neighbors. Together the projects exactly fill the half of the roll that faces you, so one always
 * turns out of sight just as it comes back around, and the roll has no ends. */
export const TURN = (count: number) => Math.PI / count;

const wrap = (index: number, count: number) => ((index % count) + count) % count;

/** The project closest to the center. */
export const atCenter = (at: number, count: number) => wrap(Math.round(at), count);

/** Signed distance of a project from the center, the short way around. */
export const offsetOnRoll = (index: number, at: number, count: number) => wrap(index - at + count / 2, count) - count / 2;

/** The roll lingers as each project reaches the center, then moves on. */
export const softNotch = (at: number) => at - Math.sin(at * 2 * Math.PI) * 0.12;

/** Where a scroll comes to rest: the next whole project in the direction it was last heading. */
export function restAfter(distance: number, heading: number) {
  const below = Math.floor(distance);
  const past = distance - below;
  return below + ((heading >= 0 ? past > COMMIT : past >= 1 - COMMIT) ? 1 : 0);
}
