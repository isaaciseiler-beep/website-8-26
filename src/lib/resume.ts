/** The résumé. The homepage, About, and the chat all read it from here. */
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
export const education: Line[] = [
  { name: "WashU", full: "Washington University in St. Louis", detail: "B.A., summa cum laude" },
];
export const honors: Line[] = [
  { name: "Fulbright Scholar", detail: "The Fulbright Program", years: "2025–2026" },
  { name: "Rhodes Scholarship Finalist", detail: "Rhodes Trust", years: "2025" },
  { name: "Truman Scholarship", detail: "Truman Foundation", years: "2024" },
];
