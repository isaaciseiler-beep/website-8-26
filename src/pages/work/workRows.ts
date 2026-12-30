import { hiddenProjectIds, orderProjectItemsForWork, projectItems } from '@/lib/siteContent';

/** Keeps the subject in view when the photo is cut to a square on a phone. */
const FOCUS: Record<string, string> = {
  'fulbright-focus-group-sponsored-by-openai': '24% 42%',
  'artificial-intelligence-in-state-government-index': '30% 50%',
  'boehringer-cares-foundation-rebrand-strategy-shift': '27% 50%',
  'congressional-office-setup-100-day-report': '50% 40%',
};

// Newest first. Projects from the same year keep their curated order.
export const workRows = orderProjectItemsForWork(projectItems)
  .filter(project => !hiddenProjectIds.has(project.id))
  .sort((a, b) => parseInt(b.year) - parseInt(a.year))
  .map(({ id, title, year, image, ask, question }) => ({ id, title, year: parseInt(year), image, focus: FOCUS[id], ask, question, href: `/projects/${id}` }));
