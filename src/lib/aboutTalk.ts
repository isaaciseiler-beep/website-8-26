import type { LinkPreview } from "./chatClient";
import { education, honors, roles, type Line } from "./resume";
import { projectItems } from "./siteContent";
import { PROFILE_BIO } from "./siteIdentity.mjs";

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
  /** Offers to write to the owner. */
  offer?: true;
}

const said = (lines: Line[]) => lines.map(({ name, full, detail, years }) => [full ?? name, detail, years].filter(Boolean).join(", ")).join("; ");
const project = (id: string): LinkPreview | undefined => {
  const item = projectItems.find(entry => entry.id === id);
  return item && { url: `/projects/${id}`, title: item.title, site: "Work", image: item.image };
};

/** What About opens with: the whole bio, word for word. */
export const OPENING: Ready = { id: "bio", ask: "Who are you?", text: PROFILE_BIO.join(" "), paragraphs: PROFILE_BIO };

/** In the order they are offered, the strongest work first. The owner's rules: each is about the owner's own work, in 7 words or fewer, and never names a politician. Every fact is already on the site. */
export const READY: Ready[] = [
  { id: "openai", ask: "What did you do at ChatGPT Lab?", text: "I was in the first ChatGPT Lab cohort, testing ChatGPT products before launch and sharing feedback and stories from real use.", card: project("openai-product-testing-and-feedback") },
  { id: "congress", ask: "What did you build in Congress?", text: "As communications director, I helped launch a new congressional office, built its local-to-national press network, and led its 100 Day Report.", card: project("congressional-office-setup-100-day-report") },
  { id: "taiwan", ask: "What did you lead in Taiwan?", text: "I pitched and led a six-session ChatGPT lab for 20 educators, then published a field guide with OpenAI’s education team.", card: project("fulbright-focus-group-sponsored-by-openai") },
  { id: "experience", ask: "Where have you worked?", text: said(roles), rows: roles },
  { id: "states", ask: "How did you benchmark state AI?", text: "I designed a 15-point benchmark of U.S. states and territories, published with the Council of State Governments. Most scored below 50 out of 100.", card: project("artificial-intelligence-in-state-government-index") },
  { id: "thesis", ask: "What did your thesis look into?", text: "Local journalism in Australia. I built and analyzed an original dataset from 17 in-depth interviews.", card: project("senior-thesis-local-journalism") },
  { id: "education", ask: "What did you study?", text: said(education), rows: education },
  { id: "honors", ask: "What honors have you received?", text: said(honors), rows: honors },
  { id: "summation", ask: "What do you do at Summation?", text: "I work in operations. Summation shows enterprise teams what changed in their business, why, and what to do next." },
  { id: "contact", ask: "How do I reach you?", text: "Write to me right here, or email isaaciseiler@gmail.com.", offer: true },
];

const plain = (text: string) => text.toLowerCase().replace(/[’']/g, "").replace(/[^a-z\s]/g, " ").replace(/\s+/g, " ").trim();
/** Typing one of these questions gets the same answer as tapping it. */
export const readyFor = (question: string, ready: Ready[]) => ready.find(({ ask }) => plain(ask) === plain(question));
