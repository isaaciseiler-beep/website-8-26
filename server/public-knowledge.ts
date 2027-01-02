import { gaps, method, missing, ranked, recommendations, score, stats } from "../src/lib/aiIndexFindings.js";
import { PROFILE_SUMMARY, SITE_URL } from "../src/lib/site.js";
import { hiddenProjectIds, projectItems, type ProjectItem } from "../src/lib/siteContent.js";

/** What the site says about Isaac, in pieces. Nothing here needs a server, so the chat on a visitor's own computer reads it too. */
export interface EvidenceMetadata {
  kind: "profile" | "current-role" | "contact" | "project" | "page" | "document";
  year?: string;
  role?: string;
  skills?: string[];
  outcomes?: string[];
  metrics?: string[];
  tags?: string[];
  limitations?: string[];
}

export interface KnowledgeChunk {
  id: string;
  title: string;
  source: string;
  content: string;
  url?: string;
  metadata?: EvidenceMetadata;
}

const PROFILE_CHUNKS: KnowledgeChunk[] = [
  {
    id: "bio",
    title: "Isaac Seiler — Current Public Profile",
    source: "Canonical public profile",
    content:
      PROFILE_SUMMARY,
    url: "/about",
    metadata: {
      kind: "profile",
      role: "Generalist",
      skills: ["strategy", "communications", "research", "writing", "AI fluency", "visual communication"],
      tags: ["biography", "about", "current", "Seattle"],
      limitations: ["Do not infer job-search status or private biographical details."],
    },
  },
  {
    id: "current-role",
    title: "Current Role at Summation",
    source: "Current public role",
    content:
      "Isaac works in operations at Summation, a decision-grade AI company in the Seattle area. Summation connects to live business data and helps enterprise teams understand what changed, why it happened, and what to do next. The role combines AI, strategy, writing, communications, and translating complex technology.",
    url: "/about",
    metadata: {
      kind: "current-role",
      role: "Operations",
      skills: ["operations", "communications", "AI", "enterprise technology", "translation"],
      tags: ["Summation", "current work", "operations", "communications", "AI"],
    },
  },
  {
    id: "contact",
    title: "Public Contact Channels",
    source: "Approved public contact information",
    content:
      `Public contact routes: email isaaciseiler@gmail.com, LinkedIn https://www.linkedin.com/in/isaacseiler/, GitHub https://github.com/isaaciseiler-beep, Substack https://substack.com/@isaacseiler, and website ${SITE_URL}.`,
    url: "mailto:isaaciseiler@gmail.com",
    metadata: {
      kind: "contact",
      tags: ["contact", "email", "LinkedIn", "GitHub", "Substack"],
      limitations: ["Only provide these public channels; do not infer private contact details."],
    },
  },
];

const PROJECT_PROFILES: Record<
  string,
  Pick<EvidenceMetadata, "role" | "skills" | "outcomes" | "metrics" | "tags" | "limitations">
> = {
  "artificial-intelligence-in-state-government-index": {
    role: "Researcher and benchmark designer",
    skills: ["AI policy", "research design", "scoring methodology", "data analysis", "public-sector strategy", "writing"],
    outcomes: ["Built a 15-criteria preparedness benchmark", "Produced state-by-state rankings and a policy roadmap"],
    metrics: ["All U.S. states and territories", "15 scoring criteria", "Most jurisdictions scored below 50/100"],
    tags: ["AI", "government", "policy", "benchmark", "index", "states", "CSG", "research"],
    limitations: ["Published with the Council of State Governments; do not imply government adoption outcomes caused by the study."],
  },
  "congressional-office-setup-100-day-report": {
    role: "Communications director and office-launch contributor",
    skills: ["communications strategy", "press relations", "operations", "team building", "crisis communications", "reporting"],
    outcomes: ["Was the founding staffer of a congressional office, integral to early hiring, planning, and operations", "Built out the office's communications and digital program", "Built a local-to-national press network", "Led the 100 Day Report"],
    metrics: ["$4M+ returned by the full office", "550 constituent cases", "9,569 constituent responses", "300+ meetings and visits"],
    tags: ["Congress", "communications", "media", "press", "operations", "public service", "campaign"],
    limitations: ["Office-wide service metrics belong to the team; attribute Isaac's role to collecting, verifying, explaining, designing, and releasing them."],
  },
  "senior-thesis-local-journalism": {
    role: "Principal qualitative researcher",
    skills: ["qualitative research", "interviewing", "coding", "media policy", "analysis", "academic writing"],
    outcomes: ["Created and analyzed an original qualitative dataset on Australian local journalism"],
    metrics: ["17 in-depth interviews"],
    tags: ["journalism", "Australia", "AI", "platforms", "democracy", "thesis", "research"],
    limitations: ["Do not expose unpublished participant identities or interview material beyond the public thesis."],
  },
  "fulbright-focus-group-sponsored-by-openai": {
    role: "Program proposer, curriculum designer, and facilitator",
    skills: ["AI literacy", "education", "facilitation", "curriculum design", "cross-cultural communication", "product adoption"],
    outcomes: ["Built a six-session educator lab", "Published a guide to nine use cases with OpenAI's education team", "Adapted the work into a conference workshop"],
    metrics: ["20 educators", "19 institutions", "6 counties", "12 grade levels", "250+ conference attendees"],
    tags: ["Fulbright", "Taiwan", "OpenAI", "ChatGPT", "education", "teachers", "AI literacy", "workshop"],
    limitations: ["Credit OpenAI for the broader ChatGPT Lab framework. Isaac pitched and led the local Taiwan program with OpenAI and ChatGPT for Education support; do not imply that he invented the Local Labs model."],
  },
  "boehringer-cares-foundation-rebrand-strategy-shift": {
    role: "Rebrand implementation and communications contributor",
    skills: ["brand implementation", "communications", "content strategy", "UX collaboration", "internal communications", "newsletter strategy"],
    outcomes: ["Carried an approved rebrand across web and internal communications", "Built an ongoing newsletter and volunteering communications system"],
    metrics: ["25+ assets", "80% newsletter open rate", "25% increase in annual employee volunteering"],
    tags: ["Boehringer", "rebrand", "brand", "website", "newsletter", "volunteering", "communications"],
    limitations: ["Isaac implemented the broader team's approved rebrand direction; do not claim he originated the vision."],
  },
  "openai-product-testing-and-feedback": {
    role: "ChatGPT Lab product tester and go-to-market feedback contributor",
    skills: ["product feedback", "user research", "go-to-market", "AI product judgment", "education", "campaign feedback"],
    outcomes: ["Contributed user feedback and public stories across multiple pre-launch ChatGPT products and campaigns"],
    metrics: ["First ChatGPT Lab cohort", "100 real student workflows collected across the Lab"],
    tags: ["OpenAI", "ChatGPT Lab", "product", "Study Mode", "Pulse", "Atlas", "Group Chats", "100 Chats"],
    limitations: ["Describe Isaac's role as a ChatGPT Lab participant and product-feedback contributor."],
  },
};

const DEFAULT_PROJECT_PROFILE: Pick<
  EvidenceMetadata,
  "role" | "skills" | "outcomes" | "metrics" | "tags" | "limitations"
> = {
  role: "Portfolio project contributor",
  skills: [],
  outcomes: [],
  metrics: [],
  tags: [],
  limitations: [],
};

/** The state AI index draws its findings as charts, so they aren't in its project text. */
const CHARTED: Record<string, string> = {
  "artificial-intelligence-in-state-government-index": [
    [...stats, ...gaps].map(({ value, label }) => `${value} ${label}`).join("; "),
    missing,
    `Every score, highest first: ${ranked.map(({ rank, state, compositeScore }) => `${rank}. ${state} ${score(compositeScore)}`).join(", ")}`,
    `Recommendations: ${recommendations.map(([title, why]) => `${title}. ${why}`).join(" ")}`,
    ...method,
  ].join("\n"),
};

const projectToChunk = (project: ProjectItem): KnowledgeChunk => {
  const profile = PROJECT_PROFILES[project.id] ?? DEFAULT_PROJECT_PROFILE;
  const sectionText = project.sections
    .map((section) =>
      [
        section.heading,
        ...(section.paragraphs ?? []),
        ...(section.bullets ?? []),
        ...(section.stats ?? []).map((stat) => `${stat.value} ${stat.label}`),
        ...(section.rows?.items ?? []).map(({ name, text }) => `${name}: ${text}`),
        section.pullQuote ?? "",
        ...(section.links ?? []).map((link) => `${link.label}: ${new URL(link.href, SITE_URL).href}`),
      ]
        .filter(Boolean)
        .join("\n"),
    )
    .join("\n\n");

  return {
    id: project.id,
    title: project.title,
    source: `${project.source} case study (${project.year})`,
    content: [project.summary, project.lead ?? "", CHARTED[project.id] ?? "", sectionText].filter(Boolean).join("\n\n"),
    url: `/projects/${project.id}`,
    metadata: {
      kind: "project",
      year: project.year,
      ...profile,
      tags: [...new Set([project.source, project.year, ...(profile.tags ?? [])])],
    },
  };
};

export const publicKnowledge: KnowledgeChunk[] = [
  ...PROFILE_CHUNKS,
  ...projectItems.filter((project) => !hiddenProjectIds.has(project.id)).map(projectToChunk),
];
