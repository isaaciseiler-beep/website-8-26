import { experienceEntries } from "@/lib/experience";
import { featuredPhotos } from "@/lib/photoAlbums";
import { CONTACT_MAILTO, GITHUB_URL, LINKEDIN_URL } from "@/lib/site";
import { projectItems } from "@/lib/siteContent";

/** The three projects on the homepage, newest first. Swap an id to swap a project; `focus` keeps the subject in the crop. */
const HOME_PROJECTS: { id: string; focus?: string }[] = [
  { id: "fulbright-focus-group-sponsored-by-openai", focus: "38% 50%" },
  { id: "artificial-intelligence-in-state-government-index", focus: "30% 50%" },
  { id: "congressional-office-setup-100-day-report", focus: "50% 40%" },
];

export type HomeCard = { key: string; title: string; detail?: string; image: string; href: string; focus?: string };

const projects = new Map(projectItems.map(project => [project.id, project]));
export const projectRows: HomeCard[][] = HOME_PROJECTS.flatMap(({ id, focus }) => {
  const project = projects.get(id);
  return project ? [[{ key: id, title: project.title, detail: project.year.slice(0, 4), image: project.image, href: `/projects/${id}`, focus }]] : [];
});

const photo = (id: string, focus?: string): HomeCard[] => {
  const match = featuredPhotos.find(item => item.large === `/photo-strip/${id}-l.jpg`);
  return match ? [{ key: id, title: match.location, image: match.large, href: `/photos?album=${encodeURIComponent(match.folder)}`, focus }] : [];
};
export const photoRows: HomeCard[][] = [photo("11"), [...photo("19", "52% 50%"), ...photo("25")]];

// Dates and roles come from the experience records, so there is one place to correct them.
const RESUME = ["summation-ai", "fulbright-taiwan", "csg-ai-index", "openai-chatgpt-lab", "boehringer-communications-strategy", "washu-ai-journalism", "us-house"];
const years = (period: string) => {
  const found = period.match(/\d{4}/g) ?? [];
  const last = /present/i.test(period) ? "Now" : found.at(-1);
  return found[0] === last ? found[0] : `${found[0]}–${last}`;
};
export const resume = RESUME.flatMap(id => {
  const entry = experienceEntries.find(item => item.id === id);
  return entry ? [{ id, organization: entry.organization, role: entry.role, years: years(entry.period), href: entry.projectIds[0] ? `/projects/${entry.projectIds[0]}` : undefined }] : [];
});

export const footerLinks = [
  { label: "Email", href: CONTACT_MAILTO },
  { label: "LinkedIn", href: LINKEDIN_URL },
  { label: "GitHub", href: GITHUB_URL },
  { label: "Résumé", href: "/isaac-seiler-resume.pdf" },
];
