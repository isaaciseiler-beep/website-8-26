import { hiddenProjectIds, orderProjectItemsForWork, projectItems } from '@/lib/siteContent';

// Newest first. Projects from the same year keep their curated order.
export const workRows = orderProjectItemsForWork(projectItems)
  .filter(project => !hiddenProjectIds.has(project.id))
  .sort((a, b) => parseInt(b.year) - parseInt(a.year))
  .map(({ id, title, year }) => ({ id, title, year: parseInt(year), href: `/projects/${id}` }));
