/** The résumé. About and the chat all read it from here. */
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
  { name: "Institute for Nonprofit News", detail: "Digital Ecosystems Research", years: "2021–2022" },
];
/**
 * The first and last month of each job, from `experience.ts`. Only the career answer's bars use them, and no page prints them.
 * A month that no source gives is left out, and that end of the bar covers the whole year: when Summation began, and when the ChatGPT Lab ended.
 */
export const roleMonths: Record<string, { from?: string; to?: string }> = {
  "OpenAI": { from: "2025-03" },
  "The Fulbright Program": { from: "2025-08", to: "2026-08" },
  "Council of State Governments": { from: "2025-06", to: "2025-07" },
  "Boehringer Ingelheim": { from: "2024-05", to: "2025-08" },
  "WashU": { from: "2024-03", to: "2025-05" },
  "U.S. House of Representatives": { from: "2022-11", to: "2023-06" },
  "DCCC": { from: "2022-06", to: "2022-08" },
  "Institute for Nonprofit News": { from: "2021-12", to: "2022-09" },
};
export const education: Line[] = [
  { name: "WashU", full: "Washington University in St. Louis", detail: "B.A., summa cum laude" },
];
export const honors: Line[] = [
  { name: "Fulbright Scholar", detail: "The Fulbright Program", years: "2025–2026" },
  { name: "Rhodes Scholarship Finalist", detail: "Rhodes Trust", years: "2025" },
  { name: "Truman Scholarship", detail: "Truman Foundation", years: "2024" },
];

/** Jobs the résumé leaves out. The owner said on 31 Dec 2026 that the chat may mention them. No page lists them, and each says only what the site already said. */
export const otherRoles: Array<Line & { years: string; said: string }> = [
  { name: "Teaching Assistant", detail: "WashU", years: "2024–2025", said: "Isaac was a teaching assistant in political science at WashU in spring 2024, then head teaching assistant in spring 2025 for a 150-person seminar, with a teaching team of 12." },
  { name: "Isaac Seiler Strategies", detail: "Founder and Consultant", years: "2024–2025", said: "Isaac founded a small consultancy, Isaac Seiler Strategies, in 2024. It helped local and federal candidates with websites, digital strategy, and rapid response, including Allyson Damikolas’s school board race in Tustin, California." },
  { name: "Student Life", detail: "Staff Writer", years: "2023–2025", said: "Isaac wrote for Student Life, WashU’s independent newspaper, from 2023 to 2025, mostly about campus politics, protest, elections, and free speech." },
  { name: "Progressive Turnout Project", detail: "Fellow", years: "2022", said: "Isaac was a fellow with the Progressive Turnout Project for the 2022 midterms, training in messaging, organizing, and digital mobilization." },
];
/** Said when someone asks for the rest. */
export const OTHER_JOBS = "A few aren’t on the résumé: teaching assistant at WashU, staff writer at Student Life, a Progressive Turnout Project fellowship, and his own small consultancy.";
