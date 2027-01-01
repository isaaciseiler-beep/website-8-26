import { HOME_INTRO } from "@/lib/siteIdentity.mjs";
import { SITE_CARD_ENTRY } from "@/lib/siteCard.mjs";
import { projectItems } from "@/lib/siteContent";

export { education, honors, roles, type Line } from "@/lib/resume";

/** The three projects on the homepage, in the owner's order. Swap an entry to swap a project. `focus` keeps the subject in the crop. */
const HOME_PROJECTS: { id: string; focus?: string }[] = [
  { id: "openai-product-testing-and-feedback", focus: "50% 50%" },
  { id: "congressional-office-setup-100-day-report", focus: "50% 40%" },
  { id: "artificial-intelligence-in-state-government-index", focus: "30% 50%" },
];

export type HomeCard = { key: string; title: string; year: string; image: string; href: string; focus?: string };

const { id: siteCard, ...siteEntry } = SITE_CARD_ENTRY;
/** The site itself comes after the projects. */
export const homeProjects: HomeCard[] = [...HOME_PROJECTS.flatMap(({ id, focus }) => {
  const project = projectItems.find(item => item.id === id);
  return project ? [{ key: id, title: project.title, year: project.year.slice(0, 4), image: project.image, href: `/projects/${id}`, focus }] : [];
}), { key: siteCard, ...siteEntry }];

export const intro = HOME_INTRO;
