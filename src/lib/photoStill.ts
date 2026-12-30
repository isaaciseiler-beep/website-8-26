/** The motion of the two ways to show one still photo from every album: a fade (PhotoNames) and an edge (PhotoEdge). */

/** Opacities for a pile of pictures, first at the bottom, that blend them in these shares. The result is always solid: the page never shows through, however many are fading. */
export function pileOpacity(shares: number[]) {
  let below = 0;
  return shares.map(share => { below += share; return share < .002 ? 0 : share / below; });
}

/** How far a new photo has been uncovered, from 0 to 1. `lead` runs ahead of `shown`, so the edge leaves as gently as it lands, never overshoots, and turns around smoothly. */
export interface Edge { lead: number; shown: number }
export const EDGE_RATE = 12, EDGE_HURRY = 22;
export function moveEdge({ lead, shown }: Edge, to: number, seconds: number, rate = EDGE_RATE): Edge {
  const keep = Math.exp(-rate * seconds), next = to + (lead - to) * keep;
  return { lead: next, shown: next + (shown - next) * keep };
}

/** The part of the frame a photo shows, as the cuts from its left and right. The edge travels the way the hand does, so a photo that arrives from the left is cut on the right. */
export const edgeCut = (shown: number, fromLeft: boolean, width: number): [left: number, right: number] => fromLeft ? [0, (1 - shown) * width] : [(1 - shown) * width, 0];

/** Whether a swipe goes through: past a quarter of the frame, or a flick the same way. `speed` is in frames a second. */
export const swipeGoes = (shown: number, speed: number) => speed > .6 ? true : speed < -.6 ? false : shown > .25;

/** The next photo along, around the end and back to the start. */
export const around = (index: number, count: number) => (index % count + count) % count;
