/** How one name or photo turns into another where it stands: on the homepage's photos and in SwapText. */

/** One whole share for the item at `index`, and none for the rest. */
export const openAt = (index: number, count: number): number[] => Array.from({ length: count }, (_, at) => at === index ? 1 : 0);

/** One name turning into another. The shares always add up to one whole name, so the line never goes blank, even when the name changes again midway. `lead` runs ahead of `shown`, which makes the start as soft as the end. */
export interface NameFade { lead: number[]; shown: number[] }
const FADE = 11;
export function fadeNames({ lead, shown }: NameFade, to: number, seconds: number, rate = FADE): NameFade {
  const keep = Math.exp(-rate * seconds);
  const next = lead.map((share, index) => { const target = index === to ? 1 : 0; return target + (share - target) * keep; });
  return { lead: next, shown: shown.map((share, index) => next[index] + (share - next[index]) * keep) };
}

/** Opacities for a pile of pictures, first at the bottom, that blend them in these shares. The result is always solid: the page never shows through, however many are fading. */
export function pileOpacity(shares: number[]) {
  let below = 0;
  return shares.map(share => { below += share; return share < .002 ? 0 : share / below; });
}
