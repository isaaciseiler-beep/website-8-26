import { PROFILE_BIO } from "@/lib/siteIdentity.mjs";
import { roles } from "@/lib/resume";
import { projectItems } from "@/lib/siteContent";

export { education, honors, roles, type Line } from "@/lib/resume";

/** The three projects on the homepage, in the owner's order. Swap an entry to swap a project. `focus` keeps the subject in the crop. */
const HOME_PROJECTS: { id: string; focus?: string }[] = [
  { id: "openai-product-testing-and-feedback", focus: "50% 50%" },
  { id: "congressional-office-setup-100-day-report", focus: "50% 40%" },
  { id: "artificial-intelligence-in-state-government-index", focus: "30% 50%" },
];

export type HomeCard = { key: string; title: string; year: string; ask: string; question?: string; image: string; href: string; focus?: string };

export const homeProjects: HomeCard[] = HOME_PROJECTS.flatMap(({ id, focus }) => {
  const project = projectItems.find(item => item.id === id);
  return project ? [{ key: id, title: project.title, year: project.year.slice(0, 4), ask: project.ask ?? "this project", question: project.question, image: project.image, href: `/projects/${id}`, focus }] : [];
});

export const bio: string[] = PROFILE_BIO;

/** The homepage shows these. The full list is on About. */
const HOME_ROLES = ["Summation", "OpenAI", "The Fulbright Program", "Council of State Governments", "U.S. House of Representatives"];
export const homeRoles = roles.filter(role => HOME_ROLES.includes(role.name));
