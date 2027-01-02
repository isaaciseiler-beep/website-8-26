import type { LinkPreview } from "./chatClient";
import type { LiveName } from "./live";
import { BY_EMAIL } from "./noteToIsaac";
import { education, honors, roles, type Line } from "./resume";
import { projectItems } from "./siteContent";

/** A question on About and its written answer. None of these ever goes to the AI. */
export interface Ready {
  id: string;
  ask: string;
  /** The whole answer in words. The AI sees it as part of the conversation when a follow-up needs it. */
  text: string;
  /** How it shows when it is more than one line of words. */
  paragraphs?: string[];
  rows?: Line[];
  card?: LinkPreview;
  /** Something to touch under the words. `text` still says what matters. */
  view?: LiveName;
  /** What `view` starts at, when the question named one thing. */
  pick?: string;
  /** Offers to write to the owner. */
  offer?: true;
  /** Said instead when the site can't send notes. */
  mail?: string;
}

const said = (lines: Line[]) => lines.map(({ name, full, detail, years }) => [full ?? name, detail, years].filter(Boolean).join(", ")).join("; ");
const project = (id: string): LinkPreview | undefined => {
  const item = projectItems.find(entry => entry.id === id);
  return item && { url: `/projects/${id}`, title: item.title, site: "Work", image: item.image };
};

/** The bio as the chat tells it: the facts of PROFILE_BIO, which pages print in the owner's own voice. */
const BIO = [
  "A generalist in AI, operations, and design, now at Summation, an AI company led by a co-founder of Opendoor and backed by Benchmark and Kleiner Perkins.",
  "Before that, he provided feedback to OpenAI on features ahead of launch and spent a year in Taiwan as a Fulbright Scholar. He also built digital programs for political campaigns and was the founding staffer of a congressional office.",
  "He’s most interested in interface design, local AI models and model alignment.",
  "Based in Seattle, WA",
];

/** What About opens with. */
export const OPENING: Ready = { id: "bio", ask: "Who is Isaac?", text: BIO.join(" "), paragraphs: BIO };

/** In the order they are offered, the strongest work first. The owner's rules: each names Isaac, never "you", is about the owner's own work, in 7 words or fewer, and never names a politician. Every fact is already on the site. */
export const READY: Ready[] = [
  { id: "experience", ask: "Where did Isaac work?", text: said(roles), rows: roles },
  { id: "openai", ask: "What did Isaac do at ChatGPT Lab?", text: "He was in the first cohort, testing ChatGPT products before launch.", view: "products", card: project("openai-product-testing-and-feedback") },
  { id: "congress", ask: "What did Isaac build in Congress?", text: "As communications director, he helped launch a new congressional office, built its local-to-national press network, and led its 100 Day Report.", card: project("congressional-office-setup-100-day-report") },
  { id: "taiwan", ask: "What did Isaac teach in Taiwan?", text: "He pitched and led a six-session ChatGPT lab for 20 educators, then published a guide to nine use cases with OpenAI’s education team.", card: project("fulbright-focus-group-sponsored-by-openai") },
  { id: "states", ask: "How did Isaac rate states on AI?", text: "On 15 public criteria, published with the Council of State Governments. Most scored below 50 out of 100.", view: "bars", card: project("artificial-intelligence-in-state-government-index") },
  { id: "thesis", ask: "What was Isaac’s journalism thesis about?", text: "Local journalism in Australia, through 17 in-depth interviews. The names are aliases.", view: "quotes", card: project("senior-thesis-local-journalism") },
  { id: "education", ask: "What did Isaac study?", text: said(education), rows: education },
  { id: "honors", ask: "What honors has Isaac received?", text: said(honors), rows: honors },
  { id: "summation", ask: "What does Isaac do at Summation?", text: "He works in operations. Summation shows enterprise teams what changed in their business, why, and what to do next." },
  { id: "contact", ask: "How do I reach Isaac?", text: "Write a note right here, or email isaaciseiler@gmail.com.", mail: BY_EMAIL, offer: true },
];

const plain = (text: string) => text.toLowerCase().replace(/[’']/g, "").replace(/[^a-z\s]/g, " ").replace(/\s+/g, " ").trim();
/** Typing one of these questions gets the same answer as tapping it. */
export const readyFor = (question: string, ready: Ready[]) => ready.find(({ ask }) => plain(ask) === plain(question));
