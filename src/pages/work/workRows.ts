import { SITE_CARD_ENTRY } from '@/lib/siteCard.mjs';
import { hiddenProjectIds, orderProjectItemsForWork, projectItems } from '@/lib/siteContent';

/** The point of each photo that stays in view in the closed square: across, then down. A third number is the point across on phones, whose photos show less. */
const FOCUS: Record<string, [number, number, number?]> = {
  'fulbright-focus-group-sponsored-by-openai': [.36, .1, .22],
  'artificial-intelligence-in-state-government-index': [.3, .4],
  'senior-thesis-local-journalism': [.5, .7],
  'boehringer-cares-foundation-rebrand-strategy-shift': [.27, .22],
  'openai-product-testing-and-feedback': [.3, .55],
  'congressional-office-setup-100-day-report': [.5, .1],
};

// Newest first. Projects from the same year keep their curated order.
export const workRows = [{ ...SITE_CARD_ENTRY }, ...orderProjectItemsForWork(projectItems)
  .filter(project => !hiddenProjectIds.has(project.id))
  .map(({ id, title, year, image }) => ({ id, title, year, image, href: `/projects/${id}` }))]
  .sort((a, b) => parseInt(b.year) - parseInt(a.year))
  .map(entry => ({ ...entry, year: parseInt(entry.year), focus: FOCUS[entry.id] ?? [.5, .5] as [number, number, number?] }));

export type WorkRowData = typeof workRows[number];
