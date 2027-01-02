import { HOME_INTRO } from "@/lib/siteIdentity.mjs";
import { SITE_CARD_ENTRY } from "@/lib/siteCard.mjs";
import { projectItems } from "@/lib/siteContent";

export { education, honors, roles, type Line } from "@/lib/resume";

/** The two projects under the site's own card on the homepage, in the owner's order; the owner wants three covers in all. Swap an entry to swap a project. `focus` keeps the subject in the crop. */
const HOME_PROJECTS: { id: string; focus?: string }[] = [
  { id: "openai-product-testing-and-feedback", focus: "50% 50%" },
  { id: "congressional-office-setup-100-day-report", focus: "50% 40%" },
];

export type HomeCard = { key: string; title: string; year: string; image: string; href: string; focus?: string };

const { id: siteCard, ...siteEntry } = SITE_CARD_ENTRY;
/** The site itself comes first. */
export const homeProjects: HomeCard[] = [{ key: siteCard, ...siteEntry }, ...HOME_PROJECTS.flatMap(({ id, focus }) => {
  const project = projectItems.find(item => item.id === id);
  return project ? [{ key: id, title: project.title, year: project.year.slice(0, 4), image: project.image, href: `/projects/${id}`, focus }] : [];
})];

export const intro = HOME_INTRO;
