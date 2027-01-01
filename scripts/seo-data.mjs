import { WRITING_OPEN } from "../src/lib/writing.mjs";
import { SITE_URL, SITE_NAME, SITE_TITLE, SITE_DESCRIPTION } from "../src/lib/siteIdentity.mjs";
export { SITE_URL, SITE_NAME, SITE_DESCRIPTION };
export const CONTACT_EMAIL = "isaaciseiler@gmail.com";
export const PREVIEW_IMAGE = {
  url: "/share-isaac-seiler.jpg",
  width: 1200,
  height: 630,
  type: "image/jpeg",
  alt: "Isaac Seiler, beside a photograph of a road in Iceland",
};

const PROJECT_IMG_BASE = "/project-images";
const projectCardImages = {
  aiClassroom: `${PROJECT_IMG_BASE}/ai-classroom.jpg`,
  aiIndex: `${PROJECT_IMG_BASE}/aiindex.jpg`,
  aiNews: `${PROJECT_IMG_BASE}/ainews.jpg`,
  biCares: `${PROJECT_IMG_BASE}/bicares.jpg`,
  boehStrategy: `${PROJECT_IMG_BASE}/boehstrategy.jpg`,
  chatLab: `${PROJECT_IMG_BASE}/chatlab.jpg`,
  capHill: `${PROJECT_IMG_BASE}/caphill.jpg`,
  congressInterview: `${PROJECT_IMG_BASE}/congressinterview.jpg`,
  nonprofitNews: `${PROJECT_IMG_BASE}/nonprofitnews.jpg`,
  politicalConsult: `${PROJECT_IMG_BASE}/politicalconsult.jpg`,
  reporting: `${PROJECT_IMG_BASE}/reporting.jpg`,
};

export const SAME_AS = [
  "https://www.linkedin.com/in/isaacseiler/",
  "https://substack.com/@isaacseiler",
  "https://github.com/isaaciseiler-beep",
];

/** `hidden` pages keep their address but are left out of menus and sitemaps. */
export const topLevelPages = [
  { path: "/writing", ...(WRITING_OPEN ? {} : { hidden: true, robots: "noindex,follow" }), navTitle: "Writing", title: "Writing | Isaac Seiler", description: "Essays by Isaac Seiler. Coming soon.", priority: "0.6", changefreq: "monthly", image: PREVIEW_IMAGE, keywords: ["Isaac Seiler writing", "essays"] },
  {
    path: "/",
    navTitle: "Home",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    sitelinkDescription: "Projects, a short bio, photographs, and music.",
    priority: "1.0",
    changefreq: "weekly",
    image: PREVIEW_IMAGE,
    keywords: ["Isaac Seiler", "generalist", "AI", "public policy", "education", "research", "communications"],
  },
  {
    path: "/about",
    navTitle: "About",
    title: "About Isaac Seiler | Generalist",
    description: "Isaac Seiler works in operations at Summation in Seattle. Bio, experience at the U.S. House and Boehringer Ingelheim, a Fulbright year in Taiwan, education, and honors.",
    sitelinkDescription: "Bio, experience, education, and honors.",
    priority: "0.95",
    changefreq: "monthly",
    image: PREVIEW_IMAGE,
    keywords: ["Isaac Seiler", "generalist", "Summation", "Seattle", "AI", "public policy"],
  },
  {
    path: "/work",
    navTitle: "Work",
    title: "Work | Isaac Seiler",
    description:
      "Projects by Isaac Seiler: a state government AI index, AI literacy in Taiwan, product feedback to OpenAI, a congressional office, and journalism research.",
    sitelinkDescription: "Selected work and case studies by Isaac Seiler.",
    priority: "0.94",
    changefreq: "weekly",
    image: { url: projectCardImages.biCares },
    keywords: ["Isaac Seiler work", "Isaac Seiler projects", "communications", "research", "strategy"],
  },
  {
    path: "/photos",
    navTitle: "Photos",
    title: "Photos | Isaac Seiler",
    description:
      "Photo albums by Isaac Seiler from Taiwan, Japan, Hong Kong, Iceland, Australia, New Zealand, Portugal, Thailand, Vietnam, Korea, and more, with a globe of where each was taken.",
    sitelinkDescription: "Photo albums from Asia, Europe, Oceania, and North America.",
    priority: "0.82",
    changefreq: "weekly",
    image: {
      url: "https://pub-9c24f6ce599b4e09bac5241fc8f8beb0.r2.dev/Taiwan/14BC8F70-A1CE-4D79-8FBE-665B57EB131F_1_105_c.jpeg",
      alt: "Taiwan travel photography by Isaac Seiler",
    },
    keywords: ["Isaac Seiler photos", "travel photography", "photo albums"],
  },
  {
    path: "/site-card",
    navTitle: "Site card",
    title: "Site card | Isaac Seiler",
    description: "How Isaac Seiler’s site works: an AI that can run on your laptop and checks its facts, private visits, pages AI can read, and motion that feels smooth.",
    sitelinkDescription: "How this site is built.",
    priority: "0.5",
    changefreq: "monthly",
    image: PREVIEW_IMAGE,
    keywords: ["Isaac Seiler website", "local AI", "site card"],
  },
];

export const projectSeo = {
  "fulbright-focus-group-sponsored-by-openai": {
    title: "Leading AI Literacy Efforts in Taiwan | Isaac Seiler",
    description:
      "Isaac Seiler pitched and led one of the first Local ChatGPT Labs, then turned what educators learned into a published resource and conference workshop.",
    image: {
      url: projectCardImages.chatLab,
      alt: "Educators participating in a Local ChatGPT Lab in Taiwan",
    },
    keywords: [
      "OpenAI for Education",
      "ChatGPT for Education",
      "Fulbright Taiwan",
      "Fulbright AI education",
      "AI in education",
      "teacher AI training",
      "AI literacy",
      "LLM fundamentals",
    ],
    about: ["ChatGPT", "OpenAI", "Fulbright Taiwan", "AI education", "teacher training", "AI literacy"],
  },
  "artificial-intelligence-in-state-government-index": {
    title: "Mapping the Rise of AI Across State Government | Isaac Seiler",
    schema: { "@type": "Dataset", temporalCoverage: "2025-08", spatialCoverage: { "@type": "Place", name: "United States" }, measurementTechnique: "15 criteria scored from public evidence" },
    description:
      "Isaac Seiler's August 2025 benchmark of generative AI adoption, training, governance, and preparedness across U.S. states and territories.",
    image: {
      url: projectCardImages.aiIndex,
      alt: "Mapping the Rise of AI Across State Government work preview",
    },
    keywords: [
      "AI state government index",
      "generative AI government",
      "state AI governance",
      "Council of State Governments",
      "GenAI preparedness",
      "public sector AI",
      "AI policy benchmark",
    ],
    about: ["generative AI", "state government", "AI governance", "public policy"],
  },
  "congressional-office-setup-100-day-report": {
    title: "Building a Congressional Operation from Scratch | Isaac Seiler",
    description:
      "Isaac Seiler helped launch a congressional office and built a press network spanning West Michigan, statewide, and national media.",
    image: {
      url: projectCardImages.capHill,
      alt: "Building a Congressional Operation from Scratch work preview",
    },
    keywords: [
      "congressional communications",
      "press strategy",
      "earned media",
      "Capitol Hill communications",
      "100 day report",
      "child labor coverage",
    ],
    about: ["Congress", "communications", "media relations", "public service"],
  },
  "senior-thesis-local-journalism": {
    title: "Investigating AI’s Impact on Journalism in Australia | Isaac Seiler",
    schema: { "@type": "Thesis", alternateName: "Holding the Line", inSupportOf: "Sociology honors degree, Washington University in St. Louis" },
    description:
      "Isaac Seiler's honors thesis analyzed AI, digital platforms, local journalism, democratic accountability, media policy, and newsroom labor through qualitative interviews.",
    image: {
      url: projectCardImages.aiNews,
      alt: "AI platforms and local journalism honors thesis project preview",
    },
    keywords: [
      "AI journalism research",
      "AI platforms journalism",
      "local journalism thesis",
      "digital platforms",
      "media policy",
      "Australia journalism",
      "qualitative interviews",
    ],
    about: ["AI", "journalism", "digital platforms", "local news", "media policy"],
  },
  "boehringer-cares-foundation-rebrand-strategy-shift": {
    title: "Bringing the Boehringer Cares Rebrand to Life | Isaac Seiler",
    description:
      "Isaac Seiler helped carry the Boehringer Cares Foundation's new brand across its website, employee communications, newsletter, and volunteering programs.",
    image: {
      url: projectCardImages.biCares,
      alt: "Boehringer Cares rebrand implementation case study preview",
    },
    keywords: [
      "Boehringer Cares Foundation",
      "rebrand implementation",
      "website rollout",
      "internal communications",
      "employee volunteering",
      "employee engagement",
      "cross-functional coordination",
    ],
    about: ["rebrand implementation", "website rollout", "internal communications", "employee engagement"],
  },
  "communications-consultancy-supporting-local-candidates": {
    image: {
      url: projectCardImages.politicalConsult,
      alt: "Campaign communications consultancy project preview",
    },
    keywords: [
      "campaign communications",
      "local candidate website",
      "digital strategy",
      "rapid response communications",
      "Tustin school board campaign",
    ],
    about: ["campaigns", "communications", "local elections", "digital strategy"],
  },
  "2022-institute-for-nonprofit-news-index-survey": {
    image: {
      url: projectCardImages.nonprofitNews,
      alt: "Institute for Nonprofit News Index Survey project preview",
    },
    keywords: [
      "Institute for Nonprofit News",
      "INN Index",
      "nonprofit news research",
      "survey synthesis",
      "journalism data",
    ],
    about: ["nonprofit journalism", "survey research", "newsrooms", "media economics"],
  },
  "exclusive-interview-with-high-visibility-congressperson": {
    image: {
      url: projectCardImages.congressInterview,
      alt: "Exclusive political interview reporting project preview",
    },
    keywords: [
      "Peter Meijer interview",
      "political reporting",
      "Congress interview",
      "impeachment vote",
      "Calvin Chimes",
    ],
    about: ["political reporting", "Congress", "interview journalism"],
  },
  "openai-product-testing-and-feedback": {
    description:
      "Isaac Seiler joined the first cohort of OpenAI's ChatGPT Lab in spring 2025, tested early versions of Study Mode, Pulse, and Atlas, and gave feedback before launch.",
    keywords: ["ChatGPT Lab", "OpenAI", "Study Mode", "ChatGPT Pulse", "ChatGPT Atlas", "product feedback"],
    about: ["ChatGPT", "OpenAI", "Study Mode", "ChatGPT Pulse", "ChatGPT Atlas"],
    // Link previews can't read the page's AVIF cover.
    image: { url: `${PROJECT_IMG_BASE}/chatgpt-campaign.jpg`, alt: "OpenAI’s ChatGPT finals campaign on a street wall" },
  },
  "stl-immigrant-refugee-support-grant-process": {
    title: "St. Louis Immigrant and Refugee Support Grant Process | Isaac Seiler",
    description:
      "A student-led philanthropy process by Isaac Seiler's WashU team evaluating and supporting St. Louis immigrant and refugee-serving nonprofits.",
    keywords: [
      "St. Louis immigrant refugee support",
      "Philanthropy Lab",
      "Casa de Salud",
      "WashU philanthropy",
      "student grantmaking",
    ],
    about: ["philanthropy", "St. Louis", "immigrant support", "nonprofits"],
  },
};

export const priorityImages = [
  {
    id: "isaac-seiler-home-preview",
    url: "/share-isaac-seiler.jpg",
    page: "/",
    title: "Isaac Seiler",
    alt: "Isaac Seiler, beside a photograph of a road in Iceland",
    caption: "Primary image for Isaac Seiler's portfolio.",
  },
  {
    id: "ai-state-government-index",
    url: projectCardImages.aiIndex,
    page: "/projects/artificial-intelligence-in-state-government-index",
    title: "Mapping the Rise of AI Across State Government",
    alt: "Mapping the Rise of AI Across State Government work preview",
    caption:
      "A public benchmark measuring generative AI adoption across U.S. states and territories.",
  },
  {
    id: "congressional-office-100-day-report",
    url: projectCardImages.capHill,
    page: "/projects/congressional-office-setup-100-day-report",
    title: "Building a Congressional Operation from Scratch",
    alt: "Building a Congressional Operation from Scratch work preview",
    caption:
      "Launching a congressional office and building its local, statewide, and national press network.",
  },
  {
    id: "ai-platforms-journalism-research",
    url: projectCardImages.aiNews,
    page: "/projects/senior-thesis-local-journalism",
    title: "Investigating AI’s Impact on Journalism in Australia",
    alt: "AI platforms and local journalism honors thesis project preview",
    caption:
      "Honors research on AI, digital platforms, local journalism, democracy, and media policy.",
  },
];

export const projectPriorityOrder = [
  "fulbright-focus-group-sponsored-by-openai",
  "artificial-intelligence-in-state-government-index",
  "senior-thesis-local-journalism",
  "congressional-office-setup-100-day-report",
  "boehringer-cares-foundation-rebrand-strategy-shift",
  "stl-immigrant-refugee-support-grant-process",
  "openai-product-testing-and-feedback",
];

export const rssProjectIds = [
  "fulbright-focus-group-sponsored-by-openai",
  "artificial-intelligence-in-state-government-index",
  "congressional-office-setup-100-day-report",
  "stl-immigrant-refugee-support-grant-process",
  "senior-thesis-local-journalism",
  "boehringer-cares-foundation-rebrand-strategy-shift",
];

export const redirectTargets = [
  {
    source: "/blog",
    destination: "/work",
  },
  {
    source: "/latest",
    destination: "/work",
  },
  {
    source: "/experience",
    destination: "/about",
  },
  {
    source: "/credentials",
    destination: "/about",
  },
  {
    source: "/resume",
    destination: "/about",
  },
  {
    source: "/projects",
    destination: "/work",
  },
  {
    source: "/projects/electric-vehicle-access-analysis",
    destination: "/work",
  },
];

export const aiCrawlerAgents = [
  "GPTBot",
  "OAI-SearchBot",
  "ChatGPT-User",
  "ClaudeBot",
  "Claude-SearchBot",
  "Claude-User",
  "Google-Extended",
  "GoogleOther",
  "GoogleOther-Image",
  "Googlebot",
  "Googlebot-Image",
  "Bingbot",
  "PerplexityBot",
  "Perplexity-User",
  "Applebot",
  "Applebot-Extended",
];

/** Only a plain year is a date a machine can read: "2025 cohort" becomes "2025". */
export const projectYear = (year) => String(year).match(/^\d{4}/)?.[0];
