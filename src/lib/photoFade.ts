/** How one name or photo turns into another where it stands: under the homepage's photos and in SwapText. */

/** One whole share for the item at `position`, and none for the rest. Between two items, they share it. */
export const openAt = (position: number, count: number) => Array.from({ length: count }, (_, index) => Math.max(0, 1 - Math.abs(position - index)));

/** One name turning into another. The shares always add up to one whole name, so the line never goes blank, even when the name changes again midway. `lead` runs ahead of `shown`, which makes the start as soft as the end. */
export interface NameFade { lead: number[]; shown: number[] }
const FADE = 11;
export function fadeNames({ lead, shown }: NameFade, to: number, seconds: number, rate = FADE): NameFade {
  const keep = Math.exp(-rate * seconds);
  const next = lead.map((share, index) => { const target = index === to ? 1 : 0; return target + (share - target) * keep; });
  return { lead: next, shown: shown.map((share, index) => next[index] + (share - next[index]) * keep) };
}
