// Shared by the application, public exports, and the build-time SEO generator.
export const SITE_URL = "https://seiler.page";
export const SITE_NAME = "Isaac Seiler";
export const SITE_TITLE = "Isaac Seiler | Generalist";
export const SITE_DESCRIPTION =
  "Isaac Seiler is a generalist in AI, public policy, education, and communications, now in operations at Summation. See projects, photos, music, and a résumé.";
export const PROFILE_SUMMARY =
  "Isaac Seiler is a generalist who works in operations at Summation, an AI company. Before that, Isaac provided feedback to OpenAI on features ahead of launch, spent a year in Taiwan as a Fulbright Scholar, built digital programs for political campaigns, and was the founding staffer of a congressional office. Isaac is most interested in interface design, local AI models and model alignment. Isaac is based in Seattle, WA.";
/** Change this by hand when the profile's facts change. Never set it from the build. */
export const PROFILE_UPDATED = "2026-12-30";
export const PROFILE_EXPERTISE = [
  "artificial intelligence", "AI literacy", "public policy", "education",
  "research", "journalism", "communications", "operations", "strategy",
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

/** One description of the person for search engines, shared by the app and the built pages. */
export const personNode = (sameAs) => ({
  "@type": "Person", "@id": `${SITE_URL}/#person`, name: SITE_NAME, url: `${SITE_URL}/`,
  description: PROFILE_SUMMARY, email: "mailto:isaaciseiler@gmail.com", image: `${SITE_URL}/share-isaac-seiler.jpg`,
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
- [Home](${SITE_URL}/): Selected projects, a short bio, photographs, and music
- [About](${SITE_URL}/about.md): Bio, experience, education, and honors
- [Work](${SITE_URL}/work.md): Every project, with links to its evidence
- [Photos](${SITE_URL}/photos.md): Albums from around the world
- [Site card](${SITE_URL}/site-card.md): How this site is built
- [The whole site](${SITE_URL}/site.md): Everything below in one file

## Projects
${projects.map(({ title, url, description }) => `- [${title}](${url}.md): ${description}`).join("\n")}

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
