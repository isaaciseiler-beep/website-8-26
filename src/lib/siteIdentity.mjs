// Shared by the application, public exports, and the build-time SEO generator.
export const SITE_URL = "https://seiler.page";
export const SITE_NAME = "Isaac Seiler";
export const SITE_TITLE = "Isaac Seiler | Generalist";
/** What shows when a link to the site is shared. The owner's exact words, with no period. */
export const SITE_DESCRIPTION =
  "Generalist in AI, operations, and design";
export const PROFILE_SUMMARY =
  "Isaac Seiler is a generalist in AI, operations, and design who works in operations at Summation, an AI company. Before that, Isaac provided feedback to OpenAI on features ahead of launch, spent a year in Taiwan as a Fulbright Scholar, built digital programs for political campaigns, and was the founding staffer of a congressional office. Isaac is most interested in interface design, local AI models and model alignment. Isaac is based in Seattle, WA.";
/** Change this by hand when the profile's facts change. Never set it from the build. */
export const PROFILE_UPDATED = "2026-12-31";
export const PROFILE_EXPERTISE = [
  "artificial intelligence", "operations", "design", "AI literacy", "public policy", "education",
  "research", "journalism", "communications", "strategy",
];
/** The homepage's one line about the owner. About doesn't use it. */
export const HOME_INTRO = "I help people make sense of AI, and put it to work.";
/** The bio, in the owner's words. About and its exports use it. The last line sits level with the foot of the photo. */
export const PROFILE_BIO = [
  "Today I work in operations at Summation, an AI company led by a co-founder of Opendoor and backed by Benchmark and Kleiner Perkins.",
  "Before that, I provided feedback to OpenAI on features ahead of launch and spent a year in Taiwan as a Fulbright Scholar. I also built digital programs for political campaigns and was the founding staffer of a congressional office.",
  "I’m most interested in interface design, local AI models and model alignment.",
  "Based in Seattle, WA",
];

/** Independent pages about Isaac that the site already links to. They back up the honors and the House role. */
const PRESS = [
  ["Seniors Darden, Seiler were Rhodes Scholars finalists", "Washington University in St. Louis", "https://source.washu.edu/2024/11/seniors-darden-seiler-were-rhodes-scholars-finalists/"],
  ["Congressional Record, May 30, 2023, page E504", "U.S. Congress", "https://www.congress.gov/118/crec/2023/05/30/169/92/CREC-2023-05-30-pt1-PgE504-3.pdf"],
];

/** The owner's portrait. It has its own page, /portrait, and leads the photos that search engines are given.
 * The owner wants it kept off About. The credit comes from the photo's own file. */
export const PORTRAIT = {
  src: "/project-images/isaac-seiler-graduation.jpg", square: "/project-images/isaac-seiler-graduation-square.jpg",
  alt: "Isaac Seiler smiling in a cap and gown, sitting on steps under a stone arch", credit: "Nicole Maric Photography",
};

/** Photos of the owner, best first, for image search and AI tools. About shows only the first (the owner's choice, 1 Jan 2027); the others are still named as photos of the person.
 * Never rename these files: image search ranks the address. */
export const PORTRAITS = [
  { src: "/project-images/isaac-seiler-portrait.jpg", alt: "Isaac Seiler laughing, with one hand over half of his face" },
  { src: "/project-images/isaac-seiler-mirror.jpg", alt: "Isaac Seiler taking a photo in a mirror, in red light" },
  { src: "/project-images/isaac-seiler-cafe.jpg", alt: "Isaac Seiler looking down at a glass on a marble café table" },
  { src: "/project-images/isaac-seiler-helicopter.jpg", alt: "Isaac Seiler in red sunglasses, standing on snow in front of a helicopter" },
];

/** The one photo on About, and the only one About may name. */
export const ABOUT_PHOTO = PORTRAITS[0];

/** One description of the person for search engines, shared by the app and the built pages. */
export const personNode = (sameAs, photos = [PORTRAIT.src, PORTRAIT.square, ...PORTRAITS.map(({ src }) => src)]) => ({
  "@type": "Person", "@id": `${SITE_URL}/#person`, name: SITE_NAME, url: `${SITE_URL}/`,
  description: PROFILE_SUMMARY, email: "mailto:isaaciseiler@gmail.com", image: photos.map((src) => `${SITE_URL}${src}`),
  jobTitle: "Operations", worksFor: { "@type": "Organization", name: "Summation", url: "https://www.summation.com/" },
  homeLocation: { "@type": "Place", name: "Seattle, WA", address: { "@type": "PostalAddress", addressLocality: "Seattle", addressRegion: "WA", addressCountry: "US" } },
  alumniOf: { "@type": "CollegeOrUniversity", name: "Washington University in St. Louis", url: "https://washu.edu/" },
  award: ["Fulbright Scholar, 2025", "Rhodes Scholarship Finalist, 2025", "Truman Scholarship, 2024"],
  knowsAbout: PROFILE_EXPERTISE, subjectOf: PRESS.map(([name, publisher, url]) => ({ "@type": "CreativeWork", name, url, publisher: { "@type": "Organization", name: publisher } })), sameAs, mainEntityOfPage: { "@id": `${SITE_URL}/about#webpage` },
});

/** The directory for AI tools, served at /llms.txt. */
export const llmsText = (projects) => `# Isaac Seiler

> ${PROFILE_SUMMARY}

## Main pages
- [Home](${SITE_URL}/): Selected projects, photographs, and music
- [About](${SITE_URL}/about.md): Bio, experience, education, and honors
- [Work](${SITE_URL}/work.md): Every project, with links to its evidence
- [Portrait](${SITE_URL}/portrait.md): A photo of Isaac
- [Photos](${SITE_URL}/photos.md): Albums from around the world
- [Site card](${SITE_URL}/site-card.md): How this site is built
- [The whole site](${SITE_URL}/site.md): Everything below in one file

## Projects
${projects.map(({ title, url, description }) => `- [${title}](${url}.md): ${description}`).join("\n")}

## Photos of Isaac
${[PORTRAIT, ...PORTRAITS].map(({ src, alt }) => `- [${alt}](${SITE_URL}${src})`).join("\n")}

## Notes on accuracy
- Isaac took part in OpenAI's ChatGPT Lab and provided product feedback. That was a program, not a job at OpenAI.
- The government AI benchmark is an August 2025 snapshot, not a picture of today.

## Optional
- [Profile as JSON](${SITE_URL}/api/public/profile)
- [Skills for Claude Code and Codex](${SITE_URL}/agents.md)
- [MCP server](${SITE_URL}/mcp): Read-only, no sign-in, Streamable HTTP
- [API description](${SITE_URL}/openapi.json): Read-only JSON, no key
- [Ask the site](${SITE_URL}/ask?q=What+does+Isaac+do): A short plain-text answer from the site's chat
`;
