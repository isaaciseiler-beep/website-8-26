import { CONTACT_MAILTO, GITHUB_URL, LINKEDIN_URL } from "@/lib/site";
import { PROFILE_BIO } from "@/lib/siteIdentity.mjs";
import { projectItems } from "@/lib/siteContent";

/** The three projects on the homepage, in the owner's order. Swap an entry to swap a project. `ask` fills in "Ask about …", and `focus` keeps the subject in the crop. */
const HOME_PROJECTS: { id: string; ask: string; focus?: string }[] = [
  { id: "openai-product-testing-and-feedback", ask: "testing for OpenAI", focus: "50% 50%" },
  { id: "congressional-office-setup-100-day-report", ask: "the congressional office", focus: "50% 40%" },
  { id: "artificial-intelligence-in-state-government-index", ask: "the state AI index", focus: "30% 50%" },
];

export type HomeCard = { key: string; title: string; year: string; ask: string; image: string; href: string; focus?: string };

export const homeProjects: HomeCard[] = HOME_PROJECTS.flatMap(({ id, ask, focus }) => {
  const project = projectItems.find(item => item.id === id);
  return project ? [{ key: id, title: project.title, year: project.year.slice(0, 4), ask, image: project.image, href: `/projects/${id}`, focus }] : [];
});

export const bio: string[] = PROFILE_BIO;

export type Line = { name: string; detail?: string; years?: string; href?: string; /** The formal name, for search engines. */ full?: string };

// These follow the owner's LinkedIn, plus two research roles the owner asked to keep: the state AI index and the WashU thesis.
export const roles: Line[] = [
  { name: "Summation", detail: "Operations", years: "2026–Now" },
  { name: "OpenAI", detail: "ChatGPT Lab", years: "2025–2026", href: "/projects/openai-product-testing-and-feedback" },
  { name: "The Fulbright Program", detail: "Taiwan Scholar", years: "2025–2026", href: "/projects/fulbright-focus-group-sponsored-by-openai" },
  { name: "Council of State Governments", detail: "AI Adoption Research", years: "2025", href: "/projects/artificial-intelligence-in-state-government-index" },
  { name: "Boehringer Ingelheim", detail: "Operations", years: "2024–2025", href: "/projects/boehringer-cares-foundation-rebrand-strategy-shift" },
  { name: "WashU", full: "Washington University in St. Louis", detail: "AI and Journalism Research", years: "2024–2025", href: "/projects/senior-thesis-local-journalism" },
  { name: "U.S. House of Representatives", detail: "Communications", years: "2022–2023", href: "/projects/congressional-office-setup-100-day-report" },
  { name: "DCCC", detail: "Communications", years: "2022" },
  { name: "Institute for Nonprofit News", detail: "Digital Ecosystems Research", years: "2021–2022", href: "/projects/2022-institute-for-nonprofit-news-index-survey" },
];
export const education: Line[] = [
  { name: "WashU", full: "Washington University in St. Louis", detail: "B.A., summa cum laude" },
];
export const honors: Line[] = [
  { name: "Fulbright Scholar", detail: "The Fulbright Program", years: "2025–2026" },
  { name: "Rhodes Scholarship Finalist", detail: "Rhodes Trust", years: "2025" },
  { name: "Truman Scholarship", detail: "Truman Foundation", years: "2024" },
];

export const footerLinks = [
  { label: "Email", href: CONTACT_MAILTO },
  { label: "LinkedIn", href: LINKEDIN_URL },
  { label: "GitHub", href: GITHUB_URL },
  { label: "Résumé", href: "/isaac-seiler-resume.pdf" },
];
