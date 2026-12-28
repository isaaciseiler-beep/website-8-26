import { hiddenProjectIds, orderProjectItemsForWork, projectItems } from '@/lib/siteContent';

// Small local crops, framed so the resting square lands on the subject.
const rowImages: Record<string, string> = {
  'artificial-intelligence-in-state-government-index': '/work-list/aiindex.webp',
  'fulbright-focus-group-sponsored-by-openai': '/work-list/chatlab.webp',
  'senior-thesis-local-journalism': '/work-list/ainews.webp',
  'boehringer-cares-foundation-rebrand-strategy-shift': '/work-list/bicares.webp',
  'openai-product-testing-and-feedback': '/work-list/chatgpt-100-chats.webp',
};

// Newest first. Projects from the same year keep their curated order.
export const workRows = orderProjectItemsForWork(projectItems)
  .filter(project => !hiddenProjectIds.has(project.id))
  .sort((a, b) => parseInt(b.year) - parseInt(a.year))
  .map(({ id, title, year, image }) => ({ id, title, year: parseInt(year), photo: rowImages[id] ?? image, href: `/projects/${id}` }));

export type WorkRowData = typeof workRows[number];
