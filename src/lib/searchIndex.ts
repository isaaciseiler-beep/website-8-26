import { inspirationItems } from "@/lib/inspirationItems";
import { albums, coverFor } from "@/lib/photoAlbums";
import { education, honors, roles, type Line } from "@/lib/resume";
import { SITE_CARD_ENTRY } from "@/lib/siteCard.mjs";
import { hiddenProjectIds, newsItems, projectItems } from "@/lib/siteContent";

export type SearchCategory = "projects" | "news" | "photos" | "about" | "inspiration" | "site";

export interface SearchDocument {
  id: string;
  category: SearchCategory;
  title: string;
  subtitle: string;
  description: string;
  href: string;
  external?: boolean;
  image?: string;
  date?: string;
  topics: string[];
  tags: string[];
  keywords: string[];
}

export interface SearchResult extends SearchDocument {
  score: number;
  reason: string;
}

export interface SearchGroup {
  category: SearchCategory;
  label: string;
  results: SearchResult[];
}

const CATEGORY_LABELS: Record<SearchCategory, string> = {
  projects: "Work",
  news: "News",
  photos: "Photos",
  about: "About",
  inspiration: "Inspiration",
  site: "This site",
};

const STOP_WORDS = new Set([
  "a",
  "about",
  "an",
  "and",
  "are",
  "as",
  "at",
  "be",
  "but",
  "by",
  "can",
  "could",
  "did",
  "do",
  "does",
  "done",
  "for",
  "from",
  "has",
  "have",
  "how",
  "i",
  "in",
  "into",
  "is",
  "isaac",
  "it",
  "like",
  "look",
  "looking",
  "me",
  "my",
  "near",
  "of",
  "on",
  "or",
  "please",
  "seiler",
  "show",
  "tell",
  "the",
  "this",
  "to",
  "you",
  "your",
  "was",
  "what",
  "where",
  "which",
  "who",
  "with",
  "work",
  "worked",
  "works",
  "would",
]);

const SEMANTIC_EXPANSIONS: Record<string, string[]> = {
  ai: ["artificial intelligence", "genai", "generative", "chatgpt", "openai", "automation", "model"],
  artificial: ["ai", "genai", "chatgpt", "openai"],
  atlas: ["browser", "chatgpt", "openai", "early testing"],
  award: ["scholarship", "truman", "rhodes", "fulbright", "honor", "recognition"],
  browser: ["atlas", "openai", "chatgpt"],
  campaign: ["candidate", "election", "politics", "communications", "digital strategy"],
  car: ["volvo", "wagon", "automotive"],
  classroom: ["education", "teaching", "learning", "study", "students"],
  climate: ["sustainability", "environment", "ev", "electric vehicle"],
  college: ["university", "campus", "student", "washu"],
  communication: ["communications", "media", "strategy", "campaign", "brand", "public affairs"],
  communications: ["communication", "media", "strategy", "campaign", "brand", "public affairs"],
  congress: ["capitol hill", "office", "government", "politics", "representative"],
  design: ["brand", "rebrand", "website", "visual", "ux"],
  education: ["teaching", "students", "classroom", "study", "learning", "fulbright", "chatgpt lab"],
  electric: ["ev", "charging", "charger", "vehicle", "infrastructure"],
  ev: ["electric vehicle", "charging", "charger", "infrastructure", "transportation"],
  fulbright: ["taiwan", "education", "teaching", "scholarship", "award", "chatgpt lab"],
  government: ["state", "public sector", "policy", "congress", "capitol hill", "lawmakers"],
  govt: ["government", "state", "public sector", "policy", "lawmakers"],
  health: ["access", "sustainable development", "boehringer", "pharmaceutical"],
  image: ["photo", "photos", "photography", "album", "picture"],
  images: ["photo", "photos", "photography", "album", "picture"],
  interview: ["journalism", "reporting", "news", "congress", "politics"],
  journalism: ["news", "media", "local news", "reporting", "newsroom", "newspaper"],
  lab: ["openai", "chatgpt", "education", "focus group"],
  learning: ["education", "study", "classroom", "students", "teaching"],
  local: ["community", "regional", "journalism", "campaign", "candidate"],
  map: ["photos", "travel", "album", "location", "gis"],
  media: ["journalism", "news", "reporting", "newspaper", "communications"],
  nonprofit: ["inn", "news", "journalism", "survey", "research"],
  photo: ["photos", "album", "photography", "camera", "travel"],
  photos: ["photo", "album", "photography", "camera", "travel"],
  pics: ["photo", "photos", "photography", "album", "travel"],
  picture: ["photo", "photos", "photography", "album"],
  pictures: ["photo", "photos", "photography", "album"],
  politics: ["campaign", "congress", "public service", "government", "policy"],
  pulse: ["openai", "chatgpt", "proactive", "personalized updates"],
  reporting: ["journalism", "news", "media", "newspaper", "interview"],
  research: ["study", "analysis", "survey", "index", "thesis", "qualitative"],
  scholar: ["scholarship", "truman", "rhodes", "fulbright", "award"],
  scholarship: ["truman", "rhodes", "fulbright", "award", "public service"],
  study: ["education", "learning", "students", "classroom", "chatgpt"],
  thesis: ["research", "journalism", "qualitative", "analysis", "washu"],
  travel: ["photos", "album", "asia", "europe", "oceania", "place"],
  truman: ["scholarship", "public service", "washu", "award"],
  website: ["portfolio", "design", "brand", "web"],
};

const projectMetadata: Record<string, { date: string; topics: string[]; tags: string[] }> = {
  "artificial-intelligence-in-state-government-index": {
    date: "2025",
    topics: ["artificial intelligence", "state government", "public policy", "benchmarking", "transparency"],
    tags: ["genai", "ai governance", "lawmakers", "training", "sandboxes", "pilots", "Council of State Governments"],
  },
  "congressional-office-setup-100-day-report": {
    date: "2023",
    topics: ["congress", "press strategy", "media relations", "public service", "office launch"],
    tags: ["capitol hill", "press network", "earned media", "child labor", "100-day report", "State of the Union"],
  },
  "senior-thesis-local-journalism": {
    date: "2025",
    topics: ["artificial intelligence", "journalism", "local news", "digital platforms", "democracy", "media policy"],
    tags: ["AI platforms", "Australia", "newsrooms", "platform dominance", "qualitative interviews", "labor precarity", "thesis"],
  },
  "communications-consultancy-supporting-local-candidates": {
    date: "2024",
    topics: ["campaign communications", "local elections", "digital strategy", "candidate websites"],
    tags: ["Allyson Damikolas", "Tustin", "school board", "social media", "rapid response", "crisis communications"],
  },
  "fulbright-focus-group-sponsored-by-openai": {
    date: "2026",
    topics: ["AI education", "OpenAI", "Fulbright", "Taiwan", "teacher training", "AI literacy"],
    tags: ["Local ChatGPT Lab", "one of the first Local Labs", "OpenAI for Education", "ChatGPT for Education", "20 educators", "19 institutions", "six counties", "classroom use cases", "published recap", "LLM fundamentals", "conference workshop"],
  },
  "openai-product-testing-and-feedback": {
    date: "2025-present",
    topics: ["OpenAI", "ChatGPT Lab", "product testing", "go-to-market", "student experience"],
    tags: ["100 Chats", "Study Mode", "Back to School", "ChatGPT Pulse", "ChatGPT Atlas", "Group Chats", "early product feedback", "launch campaigns", "Instagram"],
  },
  "boehringer-cares-foundation-rebrand-strategy-shift": {
    date: "2025",
    topics: ["rebrand implementation", "website rollout", "internal communications", "employee engagement"],
    tags: ["Boehringer Cares", "rebrand", "visual identity", "cross-functional coordination", "newsletter", "volunteering"],
  },
  "2022-institute-for-nonprofit-news-index-survey": {
    date: "2022",
    topics: ["nonprofit journalism", "survey research", "media economics", "data collection"],
    tags: ["INN Index", "Institute for Nonprofit News", "stakeholder outreach", "survey synthesis", "database"],
  },
};

const newsMetadata: Record<number, { date?: string; topics: string[]; tags: string[] }> = {
  1: { topics: ["AI education", "Fulbright", "Taiwan"], tags: ["teacher training", "AI literacy", "classroom use cases"] },
  2: { topics: ["Truman Scholarship", "public service", "Forbes"], tags: ["scholarship", "recognition", "public leadership"] },
  6: { topics: ["Rhodes Scholarship", "WashU", "recognition"], tags: ["finalist", "scholarship", "Washington University"] },
};

const albumMetadata: Record<string, string[]> = {
  Australia: ["australia", "oceania", "travel", "coast", "southern hemisphere", "landscape"],
  GranCanaria: ["canary islands", "gran canaria", "spain", "europe", "island", "volcanic", "atlantic"],
  HongKong: ["hong kong", "asia", "kowloon", "city", "urban", "maps", "harbor", "transit"],
  Iceland: ["iceland", "europe", "nordic", "glacier", "waterfall", "landscape", "road trip"],
  Indonesia: ["indonesia", "asia", "island", "southeast asia", "travel", "tropical"],
  Japan: ["japan", "asia", "tokyo", "city", "rail", "street photography", "travel"],
  Korea: ["korea", "asia", "seoul", "city", "street photography", "travel"],
  NewZealand: ["new zealand", "nz", "oceania", "mountains", "landscape", "road trip", "south island"],
  Portugal: ["portugal", "europe", "lisbon", "coast", "architecture", "atlantic"],
  Taiwan: ["taiwan", "asia", "taipei", "new taipei", "fulbright", "street photography", "travel"],
  TaiwanStrait: ["matsu", "taiwan strait", "taiwan", "islands", "coast", "military history"],
  Thailand: ["thailand", "asia", "bangkok", "southeast asia", "travel", "street"],
  Vietnam: ["vietnam", "asia", "southeast asia", "travel", "street photography"],
};

const inspirationMetadata: Record<number, string[]> = {
  1: ["portfolio", "personal website", "web design", "minimal", "creative direction"],
  2: ["music", "spotify", "artist", "soul", "r&b"],
  3: ["hong kong", "map", "place", "city", "history", "travel"],
  4: ["podcast", "internet", "culture", "search", "questions"],
  5: ["photography", "kowloon walled city", "greg girard", "video", "hong kong"],
  6: ["book", "beijing", "china", "gig economy", "labor", "memoir"],
  7: ["book", "fiction", "ottessa moshfegh", "novel", "literature"],
  9: ["openai", "merch", "store", "website", "brand", "supply co"],
  10: ["music", "album", "lyrics", "r&b", "isaia huron"],
  11: ["video", "travel", "film", "jack fitz", "vimeo"],
  12: ["volvo", "car", "wagon", "1989", "design", "automotive"],
  14: ["ricoh", "camera", "photography", "GRIIIx", "gear", "compact camera"],
  15: ["m22", "microadventures", "michigan", "outdoors", "travel"],
  16: ["michigan", "mi", "photo", "place", "midwest", "travel"],
  17: ["new zealand", "nz", "photo", "place", "travel", "oceania"],
};

const flattenProjectText = (project: (typeof projectItems)[number]) =>
  project.sections
    .flatMap((section) => [section.heading, ...(section.paragraphs ?? []), ...(section.bullets ?? []), ...(section.links?.map((link) => link.label) ?? [])])
    .join(" ");

/** The parts of About. Its organizations are found here only when no project or story is a better match. */
const RESUME = ["resume", "résumé", "cv", "curriculum vitae", "background"];
const ABOUT: { title: string; lines: Line[]; tags: string[] }[] = [
  { title: "Experience", lines: roles, tags: [...RESUME, "jobs", "career", "roles", "employment"] },
  { title: "Education", lines: education, tags: [...RESUME, "degree", "school"] },
  { title: "Honors", lines: honors, tags: [...RESUME, "awards", "scholarships"] },
];
/** The other pages the menu and the site card lead to. */
const SITE_PAGES = [
  { title: "Portrait", href: "/portrait", tags: ["headshot", "picture of Isaac"] },
  { title: "Terminal", href: "/agents", tags: ["cli", "mcp", "api", "agents", "claude", "codex"] },
  { title: "Privacy", href: "/privacy", tags: ["cookies", "tracking", "data"] },
  { title: "Terms", href: "/terms", tags: ["copyright", "license", "legal"] },
];
/** A story that only leads to a project already here would show it twice. */
const listed = new Set(projectItems.filter((project) => !hiddenProjectIds.has(project.id)).map((project) => `/projects/${project.id}`));

export const searchDocuments: SearchDocument[] = [
  ...projectItems.filter((project) => !hiddenProjectIds.has(project.id)).map((project) => {
    const meta = projectMetadata[project.id];
    return {
      id: project.id,
      category: "projects" as const,
      title: project.title,
      subtitle: `${project.source} / ${project.year}`,
      description: project.summary,
      href: `/projects/${project.id}`,
      image: project.image,
      date: meta?.date ?? project.year,
      topics: meta?.topics ?? [project.source.toLowerCase()],
      tags: meta?.tags ?? [],
      keywords: [project.source, project.year, flattenProjectText(project)],
    };
  }),
  {
    id: SITE_CARD_ENTRY.id,
    category: "projects" as const,
    title: SITE_CARD_ENTRY.title,
    subtitle: "Site card",
    description: "",
    href: SITE_CARD_ENTRY.href,
    image: SITE_CARD_ENTRY.image,
    date: SITE_CARD_ENTRY.year,
    topics: ["design", "AI agents", "interface design"],
    tags: ["site card", "colophon", "how this site is built", "stack", "credits"],
    keywords: [],
  },
  ...newsItems.filter((item) => !listed.has(item.href)).map((item) => {
    const meta = newsMetadata[item.id];
    return {
      id: `news-${item.id}`,
      category: "news" as const,
      title: item.title,
      subtitle: item.source,
      description: `${item.source}${meta?.date ? ` / ${formatDate(meta.date)}` : ""}`,
      href: item.href,
      external: item.href.startsWith("http"),
      image: item.imageUrl,
      date: meta?.date,
      topics: meta?.topics ?? [item.source],
      tags: meta?.tags ?? [],
      keywords: [item.source, item.logoAlt],
    };
  }),
  ...albums.map((album) => ({
    id: `album-${album.folder}`,
    category: "photos" as const,
    title: album.location,
    subtitle: `${album.continent} / ${album.photos.length} photos`,
    description: `Photo album from ${album.location}.`,
    href: `/photos?album=${encodeURIComponent(album.folder)}`,
    image: coverFor(album),
    topics: ["photography", "travel", "photo album", album.continent],
    tags: albumMetadata[album.folder] ?? [album.location, album.continent],
    keywords: [album.folder, album.location],
  })),
  ...ABOUT.map(({ title, lines, tags }) => ({
    id: `about-${title.toLowerCase()}`,
    category: "about" as const,
    title,
    subtitle: "About",
    description: "",
    href: `/about#${title.toLowerCase()}`,
    topics: [],
    tags,
    keywords: lines.flatMap((line) => Object.values(line).filter((value): value is string => typeof value === "string" && !value.startsWith("http"))),
  })),
  ...SITE_PAGES.map(({ title, href, tags }) => ({
    id: `site-${href.slice(1)}`,
    category: "site" as const,
    title,
    subtitle: "",
    description: "",
    href,
    topics: [],
    tags,
    keywords: [],
  })),
  ...inspirationItems.map((item) => ({
    id: `inspiration-${item.id}`,
    category: "inspiration" as const,
    title: item.title,
    subtitle: item.type,
    description: item.content || `${item.type[0].toUpperCase()}${item.type.slice(1)} inspiration item.`,
    href: item.url ?? "/#inspiration",
    external: Boolean(item.url),
    image: item.imageUrl,
    topics: ["inspiration", item.type],
    tags: inspirationMetadata[item.id] ?? [],
    keywords: [item.content, item.url ?? ""],
  })),
];

const normalize = (value: string) =>
  value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9\s-]/g, " ")
    .replace(/-/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const words = (value: string) => normalize(value).split(" ").filter(Boolean);
const uniq = <T,>(values: T[]) => [...new Set(values)];
const told = (value: string) => uniq(words(value).filter((word) => !STOP_WORDS.has(word)));

/** One letter wrong, missing, or extra. */
const slip = (a: string, b: string) => {
  if (a === b) return true;
  if (Math.abs(a.length - b.length) > 1) return false;
  let at = 0;
  while (at < a.length && a[at] === b[at]) at += 1;
  return a.slice(at + 1) === b.slice(at + 1) || a.slice(at) === b.slice(at + 1) || a.slice(at + 1) === b.slice(at)
    || a[at] === b[at + 1] && a[at + 1] === b[at] && a.slice(at + 2) === b.slice(at + 2);
};

/** Every word a document can be found by, once, sorted by how much it says about it. */
const INDEX = searchDocuments.map((doc) => ({
  doc,
  title: told(doc.title),
  about: told([doc.subtitle, doc.date ?? "", ...doc.topics, ...doc.tags].join(" ")),
  body: told([doc.description, ...doc.keywords].join(" ")),
}));
type Entry = (typeof INDEX)[number];

/** How well one word fits, by the start of words. A title counts most, then what it is about, then its text. The shorter the word, the less it can match. */
const fit = ({ title, about, body }: Entry, term: string) => {
  const starts = (list: string[]) => list.some((word) => word.startsWith(term));
  if (title.includes(term)) return 120;
  if (title[0]?.startsWith(term)) return 110;
  if (starts(title)) return 100;
  if (term.length < 2) return 0;
  if (about.includes(term)) return 55;
  if (starts(about)) return 45;
  if (term.length < 4) return 0;
  return body.includes(term) ? 16 : starts(body) ? 12 : 0;
};
/** Words that mean nearly the same, for whole words only. */
const kin = ({ title, about }: Entry, term: string) =>
  (SEMANTIC_EXPANSIONS[term] ?? []).some((phrase) => words(phrase).every((word) => title.includes(word) || about.includes(word))) ? 16 : 0;
/** One slip away from the start of a word, with the first letter right. */
const near = ({ title, about }: Entry, term: string) => {
  const almost = (word: string) => word[0] === term[0] && [-1, 0, 1].some((more) => word.length >= term.length + more && slip(term, word.slice(0, term.length + more)));
  return term.length < 4 ? 0 : title.slice(0, 1).some(almost) ? 34 : title.some(almost) ? 30 : about.some(almost) ? 20 : 0;
};

const KIND_WORDS: Record<string, SearchCategory> = { work: "projects", project: "projects", projects: "projects", news: "news", photo: "photos", photos: "photos", album: "photos", albums: "photos", about: "about", inspiration: "inspiration" };

export interface SearchAnswer { groups: SearchGroup[]; /** Nothing matched, so these are the closest things. */ close: boolean }

/** Matches from the first letter. Weak matches drop out whenever there are strong ones. */
export const findOnSite = (query: string, limitPerCategory = 5): SearchAnswer => {
  const typed = words(query);
  const useful = typed.filter((word) => !STOP_WORDS.has(word));
  // Mid-word, "a" may be on its way to "Australia".
  const terms = uniq(useful.length ? useful : typed.slice(-1));
  if (!terms.length) return { groups: [], close: false };
  const phrase = normalize(query);
  const kind = typed.length === 1 ? KIND_WORDS[typed[0]] : undefined;

  const rank = (score: (entry: Entry, term: string) => number) => {
    const found = INDEX.flatMap((entry) => {
      const { doc } = entry;
      if (kind === doc.category) return [{ ...doc, score: 100, reason: CATEGORY_LABELS[doc.category] }];
      const scores = terms.map((term) => score(entry, term));
      const hits = scores.filter(Boolean).length;
      // One or two words must both fit. A longer question only needs most of them.
      if (!hits || hits < (terms.length < 3 ? terms.length : Math.ceil(terms.length * 0.6))) return [];
      const total = scores.reduce((sum, value) => sum + value, 0) / terms.length;
      const whole = terms.length > 1 && normalize(doc.title).includes(phrase) ? 60 : 0;
      // Isaac's own work and photos come before things Isaac likes.
      return [{ ...doc, score: (total + whole) * (doc.category === "inspiration" ? 0.85 : 1), reason: CATEGORY_LABELS[doc.category] }];
    }).sort((a, b) => b.score - a.score);
    const floor = (found[0]?.score ?? 0) * 0.35;
    return found.filter((result) => result.score >= floor);
  };
  let results = rank((entry, term) => Math.max(fit(entry, term), kin(entry, term)));
  const close = !results.length;
  if (close) results = rank((entry, term) => Math.max(fit(entry, term), near(entry, term))).slice(0, 3);

  // The kind with the best match comes first.
  const order = uniq(results.map((result) => result.category));
  const limit = phrase.length === 1 ? Math.min(3, limitPerCategory) : limitPerCategory;
  return {
    close: close && results.length > 0,
    groups: order.map((category) => ({ category, label: CATEGORY_LABELS[category], results: results.filter((result) => result.category === category).slice(0, limit) })),
  };
};

export const searchSite = (query: string, limitPerCategory = 5) => findOnSite(query, limitPerCategory).groups;

export const hasSearchResults = (groups: SearchGroup[]) => groups.some((group) => group.results.length > 0);

export function formatDate(date: string) {
  if (/^\d{4}$/.test(date)) return date;
  const parsed = new Date(`${date}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return date;
  return new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric" }).format(parsed);
}
