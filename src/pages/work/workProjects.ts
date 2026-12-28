import { hiddenProjectIds, orderProjectItemsForWork, projectItems, type ProjectItem } from '@/lib/siteContent';

// Small local crops, 2.1:1 with the subject in the left square.
const photos: Record<string, string> = {
  'fulbright-focus-group-sponsored-by-openai': '/work-list/chatlab.webp',
  'artificial-intelligence-in-state-government-index': '/work-list/aiindex.webp',
  'senior-thesis-local-journalism': '/work-list/ainews.webp',
  'boehringer-cares-foundation-rebrand-strategy-shift': '/work-list/bicares.webp',
  'openai-product-testing-and-feedback': '/work-list/chatgpt-100-chats.webp',
};

// One color picked from each photo.
const colors: Record<string, string> = {
  'fulbright-focus-group-sponsored-by-openai': '#c9732c',
  'artificial-intelligence-in-state-government-index': '#e8503a',
  'senior-thesis-local-journalism': '#8a5a3c',
  'boehringer-cares-foundation-rebrand-strategy-shift': '#7f9b2f',
  'openai-product-testing-and-feedback': '#d3dc2f',
  'congressional-office-setup-100-day-report': '#2747a6',
};

export interface WorkProject extends ProjectItem { photo: string; color: string; href: string }

// Newest first. Projects from the same year keep their curated order.
export const workProjects: WorkProject[] = orderProjectItemsForWork(projectItems)
  .filter(project => !hiddenProjectIds.has(project.id))
  .sort((a, b) => parseInt(b.year) - parseInt(a.year))
  .map(project => ({ ...project, photo: photos[project.id] ?? project.image, color: colors[project.id] ?? 'currentColor', href: `/projects/${project.id}` }));
