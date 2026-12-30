import { hiddenProjectIds, orderProjectItemsForWork, projectItems } from '@/lib/siteContent';

/** The point of each photo that stays in view in the closed square: across, then down. */
const FOCUS: Record<string, [number, number]> = {
  'fulbright-focus-group-sponsored-by-openai': [.24, .42],
  'artificial-intelligence-in-state-government-index': [.3, .5],
  'boehringer-cares-foundation-rebrand-strategy-shift': [.27, .5],
  'congressional-office-setup-100-day-report': [.5, .4],
};

/** The same for the small photos of the joined column, which show less of each picture. */
const CLOSE: Record<string, [number, number]> = {
  'fulbright-focus-group-sponsored-by-openai': [.22, .1],
  'artificial-intelligence-in-state-government-index': [.3, .4],
  'senior-thesis-local-journalism': [.5, .7],
  'boehringer-cares-foundation-rebrand-strategy-shift': [.27, .22],
  'openai-product-testing-and-feedback': [.3, .55],
  'congressional-office-setup-100-day-report': [.5, .1],
};

// Newest first. Projects from the same year keep their curated order.
export const workRows = orderProjectItemsForWork(projectItems)
  .filter(project => !hiddenProjectIds.has(project.id))
  .sort((a, b) => parseInt(b.year) - parseInt(a.year))
  .map(({ id, title, year, image }) => ({ id, title, year: parseInt(year), image, focus: FOCUS[id] ?? [.5, .5] as [number, number], close: CLOSE[id] ?? [.5, .5] as [number, number], href: `/projects/${id}` }));

export type WorkRowData = typeof workRows[number];
