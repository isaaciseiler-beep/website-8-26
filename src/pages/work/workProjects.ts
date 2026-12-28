import { hiddenProjectIds, orderProjectItemsForWork, projectItems, type ProjectItem } from '@/lib/siteContent';

// Local crops. The congressional photo is served remotely.
const photos: Record<string, string> = {
  'fulbright-focus-group-sponsored-by-openai': '/work-list/chatlab-large.webp',
  'artificial-intelligence-in-state-government-index': '/work-list/aiindex-large.webp',
  'senior-thesis-local-journalism': '/work-list/ainews-large.webp',
  'boehringer-cares-foundation-rebrand-strategy-shift': '/work-list/bicares-large.webp',
  'openai-product-testing-and-feedback': '/work-list/chatgpt-100-chats-large.webp',
};

export interface WorkProject extends ProjectItem { photo: string; href: string }

// Newest first. Projects from the same year keep their curated order.
export const workProjects: WorkProject[] = orderProjectItemsForWork(projectItems)
  .filter(project => !hiddenProjectIds.has(project.id))
  .sort((a, b) => parseInt(b.year) - parseInt(a.year))
  .map(project => ({ ...project, photo: photos[project.id] ?? project.image, href: `/projects/${project.id}` }));
