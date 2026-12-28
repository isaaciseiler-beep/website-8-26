import { hiddenProjectIds, orderProjectItemsForWork, projectItems, type ProjectItem } from '@/lib/siteContent';

interface WorkMedia { small?: string; large?: string; focus: [x: number, y: number]; clause: string; pale?: boolean }

// Local photo sizes, where the subject sits (percent), and the title retold as
// part of one sentence.
const media: Record<string, WorkMedia> = {
  'fulbright-focus-group-sponsored-by-openai': { small: '/work-list/chatlab.webp', large: '/work-list/chatlab-large.webp', focus: [50, 32], clause: 'led AI literacy efforts in Taiwan' },
  'artificial-intelligence-in-state-government-index': { small: '/work-list/aiindex.webp', large: '/work-list/aiindex-large.webp', focus: [34, 37], clause: 'mapped the rise of AI across state government' },
  'senior-thesis-local-journalism': { small: '/work-list/ainews.webp', large: '/work-list/ainews-large.webp', focus: [52, 68], clause: 'investigated AI’s impact on journalism in Australia' },
  'boehringer-cares-foundation-rebrand-strategy-shift': { small: '/work-list/bicares.webp', large: '/work-list/bicares-large.webp', focus: [50, 32], clause: 'brought the Boehringer Cares rebrand to life' },
  'openai-product-testing-and-feedback': { small: '/work-list/chatgpt-100-chats.webp', large: '/work-list/chatgpt-100-chats-large.webp', focus: [48, 42], pale: true, clause: 'helped shape OpenAI’s products before launch' },
  'congressional-office-setup-100-day-report': { focus: [54, 20], clause: 'built a congressional operation from scratch' },
};

export interface WorkProject extends ProjectItem { small: string; large: string; focus: [number, number]; clause: string; href: string; pale: boolean }

// Newest first. Projects from the same year keep their curated order.
export const workProjects: WorkProject[] = orderProjectItemsForWork(projectItems)
  .filter(project => !hiddenProjectIds.has(project.id))
  .sort((a, b) => parseInt(b.year) - parseInt(a.year))
  .map(project => {
    const item = media[project.id];
    return {
      ...project,
      small: item?.small ?? project.image,
      large: item?.large ?? project.image,
      focus: item?.focus ?? [50, 50],
      clause: item?.clause ?? project.title,
      // Mostly white, so it needs a tint to hold an edge against a white page.
      pale: item?.pale ?? false,
      href: `/projects/${project.id}`,
    };
  });

export const workYears = [...new Set(workProjects.map(project => parseInt(project.year)))]
  .map(year => ({ year, projects: workProjects.filter(project => parseInt(project.year) === year) }));
