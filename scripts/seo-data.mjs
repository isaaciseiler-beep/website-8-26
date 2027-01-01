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

/** A link preview, made by scripts/make-share-cards.mjs. Search engines get the plain photo instead, without words on it. */
const card = (name, alt) => ({ url: `/share/${name}.jpg`, width: 1200, height: 630, type: "image/jpeg", alt });

const PROJECT_IMG_BASE = "/project-images";
const projectCardImages = {
  aiClassroom: `${PROJECT_IMG_BASE}/ai-classroom.jpg`,
  aiIndex: `${PROJECT_IMG_BASE}/aiindex.jpg`,
  aiNews: `${PROJECT_IMG_BASE}/ainews.jpg`,
  biCares: `${PROJECT_IMG_BASE}/bicares.jpg`,
  boehStrategy: `${PROJECT_IMG_BASE}/boehstrategy.jpg`,
  campaign: `${PROJECT_IMG_BASE}/chatgpt-campaign.jpg`,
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

/** The index's rankings as a file, for anyone citing them. The build writes it. */
export const INDEX_CSV = "/data/state-government-ai-index-2025.csv";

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
    description: "Isaac Seiler works in operations at Summation in Seattle, after the U.S. House, Boehringer Ingelheim, and a Fulbright year in Taiwan.",
    sitelinkDescription: "Bio, experience, education, and honors.",
    priority: "0.95",
    changefreq: "monthly",
    image: PREVIEW_IMAGE,
    keywords: ["Isaac Seiler", "generalist", "Summation", "Seattle", "AI", "public policy"],
  },
  {
    path: "/work",
    navTitle: "Work",
    title: "AI, Policy and Research Projects | Isaac Seiler",
    description:
      "Projects by Isaac Seiler: a state government AI index, AI literacy in Taiwan, product feedback to OpenAI, a congressional office, and journalism research.",
    sitelinkDescription: "Selected work and case studies by Isaac Seiler.",
    priority: "0.94",
    changefreq: "weekly",
    image: { url: projectCardImages.biCares, alt: "Boehringer Cares volunteers packing shirts at a table" },
    card: card("work", "Projects by Isaac Seiler, beside a row of project photos"),
    keywords: ["Isaac Seiler work", "Isaac Seiler projects", "communications", "research", "strategy"],
  },
  {
    path: "/photos",
    navTitle: "Photos",
    title: "Travel Photos | Isaac Seiler",
    description:
      "Travel photos by Isaac Seiler from Taiwan, Japan, Hong Kong, Iceland, Australia, New Zealand, Portugal, Thailand, Vietnam, Korea, and more.",
    sitelinkDescription: "Photo albums from Asia, Europe, Oceania, and North America.",
    priority: "0.82",
    changefreq: "weekly",
    image: { url: "/photo-strip/07-l.jpg", alt: "A yellow house below a steep mountain in Iceland, photographed by Isaac Seiler" },
    card: card("photos", "Travel photos by Isaac Seiler, open on a yellow house below a mountain in Iceland"),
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
    title: "Fulbright Taiwan ChatGPT Lab: AI for Educators | Isaac Seiler",
    description:
      "Isaac Seiler ran one of the first Local ChatGPT Labs: six sessions for educators in Taiwan, then nine practical uses published by OpenAI.",
    image: {
      url: projectCardImages.chatLab,
      alt: "Two people holding the 100 Chats book in a cafe",
    },
    card: card("taiwan", "Fulbright Taiwan ChatGPT Lab, beside two people holding the 100 Chats book"),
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
    title: "State Government AI Index: All 50 States Ranked | Isaac Seiler",
    schema: { "@type": "Dataset", temporalCoverage: "2025-08", spatialCoverage: { "@type": "Place", name: "United States" }, measurementTechnique: "15 criteria scored from public evidence", distribution: { "@type": "DataDownload", encodingFormat: "text/csv", contentUrl: `${SITE_URL}${INDEX_CSV}` } },
    description:
      "How ready are U.S. states for generative AI? Isaac Seiler scored 56 governments in August 2025. Maryland, California and Arizona lead, and most scored below 50.",
    image: {
      url: projectCardImages.aiIndex,
      alt: "Governor Josh Shapiro speaking at an event with OpenAI and Carnegie Mellon University",
    },
    card: card("state-ai-index", "State Government AI Index, beside a map of states that is brighter where a government scored higher"),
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
    title: "Starting a Congressional Office: First 100 Days | Isaac Seiler",
    description:
      "Isaac Seiler was the first staff member of a new congressional office, built its press network from scratch, and led its 100 Day Report in 2023.",
    image: {
      url: projectCardImages.capHill,
      alt: "Isaac Seiler talking with a congressional colleague outside the U.S. Capitol",
    },
    card: card("congress", "First 100 Days in Congress, beside Isaac Seiler outside the U.S. Capitol"),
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
    title: "AI and Local News in Australia: Honors Thesis | Isaac Seiler",
    schema: { "@type": "Thesis", alternateName: "Holding the Line", inSupportOf: "Sociology honors degree, Washington University in St. Louis" },
    description:
      "Isaac Seiler interviewed 17 people in Australian journalism on why local news is shrinking, what platforms and AI change, and which policies help.",
    image: {
      url: projectCardImages.aiNews,
      alt: "Hands reaching over newspapers on a stand",
    },
    card: card("local-news", "AI and Local News in Australia, beside newspapers on a stand"),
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
    title: "Boehringer Cares Foundation Rebrand | Isaac Seiler",
    description:
      "Isaac Seiler helped roll out the Boehringer Cares Foundation's new brand. Annual volunteering rose 25% and its newsletter reached an 80% open rate.",
    image: {
      url: projectCardImages.biCares,
      alt: "Boehringer Cares volunteers packing shirts at a table",
    },
    card: card("boehringer-cares", "Boehringer Cares Foundation Rebrand, beside volunteers packing shirts at a table"),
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
    title: "ChatGPT Lab: Testing OpenAI’s Products Early | Isaac Seiler",
    card: card("chatgpt-lab", "ChatGPT Lab, beside OpenAI’s ChatGPT finals campaign on a street wall"),
    description:
      "Isaac Seiler joined the first cohort of OpenAI's ChatGPT Lab in 2025 and tested Study Mode, Pulse, Atlas and group chats before launch.",
    keywords: ["ChatGPT Lab", "OpenAI", "Study Mode", "ChatGPT Pulse", "ChatGPT Atlas", "product feedback"],
    about: ["ChatGPT", "OpenAI", "Study Mode", "ChatGPT Pulse", "ChatGPT Atlas"],
    // Link previews can't read the page's AVIF cover.
    image: { url: projectCardImages.campaign, alt: "OpenAI’s ChatGPT finals campaign on a street wall" },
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
    id: "chatgpt-lab",
    url: projectCardImages.campaign,
    page: "/projects/openai-product-testing-and-feedback",
    title: "ChatGPT Lab",
    alt: "OpenAI’s ChatGPT finals campaign on a street wall",
    caption: "Testing OpenAI's products before launch in the first ChatGPT Lab.",
  },
  {
    id: "fulbright-taiwan-chatgpt-lab",
    url: projectCardImages.chatLab,
    page: "/projects/fulbright-focus-group-sponsored-by-openai",
    title: "Fulbright Taiwan ChatGPT Lab",
    alt: "Two people holding the 100 Chats book in a cafe",
    caption: "A local ChatGPT Lab for educators in Taiwan.",
  },
  {
    id: "ai-state-government-index",
    url: projectCardImages.aiIndex,
    page: "/projects/artificial-intelligence-in-state-government-index",
    title: "Mapping the Rise of AI Across State Government",
    alt: "Governor Josh Shapiro speaking at an event with OpenAI and Carnegie Mellon University",
    caption:
      "A public benchmark measuring generative AI adoption across U.S. states and territories.",
  },
  {
    id: "congressional-office-100-day-report",
    url: projectCardImages.capHill,
    page: "/projects/congressional-office-setup-100-day-report",
    title: "Building a Congressional Operation from Scratch",
    alt: "Isaac Seiler talking with a congressional colleague outside the U.S. Capitol",
    caption:
      "Launching a congressional office and building its local, statewide, and national press network.",
  },
  {
    id: "ai-platforms-journalism-research",
    url: projectCardImages.aiNews,
    page: "/projects/senior-thesis-local-journalism",
    title: "Investigating AI’s Impact on Journalism in Australia",
    alt: "Hands reaching over newspapers on a stand",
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
  "openai-product-testing-and-feedback",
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
