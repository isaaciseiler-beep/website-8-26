// Shared by the application, public exports, and the build-time SEO generator.
export const SITE_URL = "https://seiler.page";
export const SITE_NAME = "Isaac Seiler";
export const SITE_TITLE = "Isaac Seiler | Generalist";
export const SITE_DESCRIPTION =
  "Isaac Seiler is a generalist in AI, public policy, education, and communications, now in operations at Summation. See projects, photos, music, and a résumé.";
export const PROFILE_SUMMARY =
  "Isaac Seiler is a generalist who works in operations at Summation, an AI company. Before that, Isaac provided feedback to OpenAI on features ahead of launch, spent a year in Taiwan as a Fulbright Scholar, built digital programs for political campaigns, and was the founding staffer of a congressional office. Isaac is based in Seattle, WA.";
/** Change this by hand when the profile's facts change. Never set it from the build. */
export const PROFILE_UPDATED = "2026-12-29";
export const PROFILE_EXPERTISE = [
  "artificial intelligence", "AI literacy", "public policy", "education",
  "research", "journalism", "communications", "operations", "strategy",
];
/** The bio, in the owner's words. The homepage, About exports, and AI answers all use it. */
export const PROFILE_BIO = [
  "I help people make sense of AI, and put it to work.",
  "Today I work in operations at Summation, an AI company led by a co-founder of Opendoor and backed by Benchmark and Kleiner Perkins.",
  "Before that, I provided feedback to OpenAI on features ahead of launch and spent a year in Taiwan as a Fulbright Scholar. I also built digital programs for political campaigns and was the founding staffer of a congressional office.",
  "I’m based in Seattle, WA.",
];

/** One description of the person for search engines, shared by the app and the built pages. */
export const personNode = (sameAs) => ({
  "@type": "Person", "@id": `${SITE_URL}/#person`, name: SITE_NAME, url: `${SITE_URL}/`,
  description: PROFILE_SUMMARY, email: "mailto:isaaciseiler@gmail.com", image: `${SITE_URL}/webpreview-linkedin.png`,
  jobTitle: "Operations", worksFor: { "@type": "Organization", name: "Summation", url: "https://www.summation.com/" },
  homeLocation: { "@type": "Place", name: "Seattle, WA", address: { "@type": "PostalAddress", addressLocality: "Seattle", addressRegion: "WA", addressCountry: "US" } },
  alumniOf: { "@type": "CollegeOrUniversity", name: "Washington University in St. Louis", url: "https://washu.edu/" },
  award: ["Fulbright Scholar, 2025", "Rhodes Scholarship Finalist, 2025", "Truman Scholarship, 2024"],
  knowsAbout: PROFILE_EXPERTISE, sameAs, mainEntityOfPage: { "@id": `${SITE_URL}/about#webpage` },
});

/** The directory for AI tools, served at /llms.txt. */
export const llmsText = (projects) => `# Isaac Seiler

> ${PROFILE_SUMMARY}

## Main pages
- [Home](${SITE_URL}/): Selected projects, a short bio, photographs, music, and a résumé
- [About](${SITE_URL}/about.md): Bio, experience, education, and honors
- [Work](${SITE_URL}/work.md): Every project, with links to its evidence
- [Photos](${SITE_URL}/photos.md): Albums from around the world
- [Music](${SITE_URL}/photos/music.md): Records Isaac likes

## Projects
${projects.map(({ title, url, description }) => `- [${title}](${url}.md): ${description}`).join("\n")}

## Notes on accuracy
- Isaac took part in OpenAI's ChatGPT Lab and provided product feedback. That was a program, not a job at OpenAI.
- The government AI benchmark is an August 2025 snapshot, not a picture of today.

## Optional
- [Profile as JSON](${SITE_URL}/api/public/profile)
- [Guide for AI agents](${SITE_URL}/agents)
- [MCP endpoint](${SITE_URL}/mcp): Read-only
`;
