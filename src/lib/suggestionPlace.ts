/** How many questions sit above the chat box. */
export const ROWS = 3;

/** Which part of the page is on screen, counting from 0. `tops` are the tops of every part after the first. */
export function partOnScreen(tops: number[], view: number, left: number, gone = Infinity) {
  // The top of a page is always the first part, however much of the next one a screen can fit.
  if (gone < view * .1) return 0;
  // The last parts can be too short to reach the middle, so the line runs down to meet them as the page ends.
  const line = view * (.5 + .5 * Math.max(0, Math.min(1, 1 - left / (view * .5))));
  return tops.filter(top => top <= line).length;
}
