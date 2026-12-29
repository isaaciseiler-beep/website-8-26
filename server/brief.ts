import type { AssistantIntent } from "./assistant.js";
import { getKnowledgeChunks } from "./knowledge.js";

/** The homepage Ask box keeps one fixed height, so its answers have to fit. */
export const BRIEF_MAX_CHARS = 200;

export const BRIEF_INSTRUCTIONS = `

Format for this visitor: the answer appears in a small fixed space. Reply in one or two complete sentences, under 30 words and ${BRIEF_MAX_CHARS - 20} characters in total. Plain text only: no lists, headings, links, or line breaks. This overrides any longer length given above.`;

/** Shortens an answer to whole sentences. Only a single overlong sentence is ever cut. */
export const fitBrief = (value: string) => {
  const text = value.replace(/\s+/g, " ").trim();
  if (text.length <= BRIEF_MAX_CHARS) return text;
  // A sentence ends at punctuation followed by a space and a capital, which skips decimals and addresses.
  const sentences = text.split(/(?<=[.!?])\s+(?=[A-Z“"'])/);
  let fitted = "";
  for (const sentence of sentences) {
    const next = fitted ? `${fitted} ${sentence}` : sentence;
    if (next.length > BRIEF_MAX_CHARS) break;
    fitted = next;
  }
  if (fitted) return fitted;
  const cut = text.slice(0, BRIEF_MAX_CHARS - 1);
  return `${cut.slice(0, cut.lastIndexOf(" ")).replace(/[,;:.\s]+$/, "")}…`;
};

export type BriefAnswer = { answer: string; source?: { id: string; title: string; url: string } };

const work = { id: "work", title: "Work", url: "/work" };
const about = { id: "about", title: "About", url: "/about" };

/** Said plainly, instead of answering a different question. */
const NOT_COVERED: BriefAnswer = {
  answer: "The site doesn’t cover that, but you can ask Isaac at isaaciseiler@gmail.com. I can tell you about Isaac’s AI work, time in Congress, or teaching in Taiwan.",
};

/** Small talk gets a reply of its own. It never needs a search or a model. */
export const smallTalk = (question: string): string | null => {
  const text = question.toLowerCase().replace(/[^a-z\s']/g, " ").replace(/\s+/g, " ").trim();
  if (/^(?:hi+|hey+|hello+|hiya|howdy|yo|sup|greetings|good (?:morning|afternoon|evening))(?: (?:there|again|isaac|everyone|all))?$/.test(text)) {
    return "Hi there! Ask me anything about Isaac’s work, like his AI projects, his time in Congress, or teaching in Taiwan.";
  }
  if (/^(?:(?:hi|hey|hello) )?(?:how are you|how's it going|what's up|whats up)(?: (?:doing|today))*$/.test(text)) {
    return "Doing well, thanks for asking! What would you like to know about Isaac’s work?";
  }
  if (/^(?:thanks|thank you|thx|ty|cheers)(?: (?:so much|a lot|very much|again))?$/.test(text)) return "You’re welcome! Ask me anything else about Isaac’s work.";
  if (/^(?:help|what can (?:you do|i ask)(?: you)?|who are you|what are you)$/.test(text)) {
    return "I answer questions about Isaac’s published work. Try asking about his AI projects, his time in Congress, or teaching in Taiwan.";
  }
  if (/^(?:bye|goodbye|see you|see ya|good night)$/.test(text)) return "Thanks for stopping by!";
  return null;
};

export const PUBLISHED_BRIEFS: Record<string, string> = {
  bio: "Isaac works in operations at Summation, an AI company, and has also worked in public policy, education, research, and journalism. Isaac is based in Seattle, WA.",
  "current-role": "Isaac works in operations at Summation, a Seattle-area AI company that shows enterprise teams what changed in their business, why, and what to do next.",
  "artificial-intelligence-in-state-government-index": "Isaac designed a 15-point benchmark of how ready U.S. states and territories are for AI, published with the Council of State Governments. Most scored below 50 out of 100.",
  "congressional-office-setup-100-day-report": "As communications director, Isaac helped launch a new congressional office, built its local-to-national press network, and led its 100 Day Report.",
  "senior-thesis-local-journalism": "For his senior thesis, Isaac studied local journalism in Australia. He built and analyzed his own dataset from 17 in-depth interviews.",
  "fulbright-focus-group-sponsored-by-openai": "Isaac pitched and led a six-session ChatGPT lab for 20 educators in Taiwan, then published a field guide with OpenAI’s education team.",
  "boehringer-cares-foundation-rebrand-strategy-shift": "Isaac helped roll out the Boehringer Cares Foundation’s rebrand across its website and internal communications, and built its ongoing newsletter.",
  "openai-product-testing-and-feedback": "Isaac was in the first ChatGPT Lab cohort. He tested ChatGPT products before launch and shared feedback and stories from real use.",
};

const PROJECT_BRIEFS = new Set(Object.keys(PUBLISHED_BRIEFS).filter((id) => id !== "bio" && id !== "current-role"));

/** The published project a visitor is looking at, or nothing for any other value. */
export const projectOnScreen = (value: unknown) => {
  if (typeof value !== "string" || !PROJECT_BRIEFS.has(value)) return null;
  return getKnowledgeChunks().find((chunk) => chunk.id === value) ?? null;
};

// Checked in order. A string points to a published brief. A broad topic gives way to a project that matches better.
const TOPICS: Array<[pattern: RegExp, reply: BriefAnswer | string, broad?: boolean]> = [
  [/\bhow old\b|\bcan (?:he|isaac|they) (?:code|program)\b/, NOT_COVERED],
  [/\b(?:photos?|photograph\w*|pictures?|camera|travel\w*)\b/, { answer: "Isaac takes photos too. His albums run from New Zealand to Portugal, and you can browse them all on the Photos page.", source: { id: "photos", title: "Photos", url: "/photos" } }],
  [/\b(?:music|albums?|songs?|artists?|bands?|listen\w*|records)\b/, { answer: "Isaac keeps a stack of favorite records on the site, with Cleo Sol, Kelela, Doja Cat, and Lucky Daye in it. Flip through them on the Music page.", source: { id: "music", title: "Music", url: "/photos/music" } }],
  [/\b(?:awards?|honors(?! (?:thesis|research))|scholarships?|truman|rhodes)\b/, { answer: "Isaac was a Fulbright Scholar in Taiwan, won the Truman Scholarship, and was a Rhodes Scholarship finalist.", source: about }],
  [/\b(?:go|went) to (?:school|college|university)\b|\b(?:college|degrees?|majored|washu|alma mater)\b|\b(?:he|isaac|they) study\b(?! mode)|\b(?:his|their|isaac's) education\b(?! work)/, { answer: "Isaac graduated summa cum laude from Washington University in St. Louis, with a senior thesis on AI and local journalism in Australia.", source: about }],
  [/\bbefore summation\b|\b(?:past|previous|earlier) (?:jobs?|roles?|work|experience)\b|\bworked (?:with|for|at)\W*$/, { answer: "Before Summation, Isaac was a Fulbright Scholar in Taiwan and tested ChatGPT products with OpenAI. Earlier came Boehringer Ingelheim and the U.S. House.", source: about }],
  [/\b(?:live|lives|living|located|based|hometown)\b/, { answer: "Isaac is based in Seattle, WA.", source: about }],
  [/\b(?:accomplish\w*|achieve\w*|proud\w*|impressive)\b/, { answer: "A few stand out: being a congressional office’s founding staffer, leading a ChatGPT lab for educators in Taiwan, and scoring 56 U.S. states and territories on AI.", source: work }],
  [/\b(?:leaders?|leadership|manage[ds]?|manager|teams?)\b/, { answer: "Isaac led a ChatGPT lab for 20 educators in Taiwan, and ran communications as a congressional office’s founding staffer.", source: work }],
  [/\b(?:strengths?|strongest|skills?|good at|best at|hire|qualified|qualifications)\b/, { answer: "Isaac’s strengths are strategy, communications, research, and writing, along with a hands-on understanding of AI. His projects show each one at work.", source: work }],
  [/\b(?:taiwan|fulbright|teach\w*|educat\w*|classrooms?)\b/, "fulbright-focus-group-sponsored-by-openai"],
  [/\b(?:congress\w*|capitol|press|100 day)\b/, "congressional-office-setup-100-day-report"],
  [/\b(?:states?|governments?|benchmark|index)\b/, "artificial-intelligence-in-state-government-index"],
  [/\b(?:thesis|journalis\w*|australia\w*)\b/, "senior-thesis-local-journalism"],
  [/\b(?:boehringer|rebrand\w*|newsletter)\b/, "boehringer-cares-foundation-rebrand-strategy-shift"],
  [/\b(?:summation|current(?:ly)?|now|today|job)\b/, "current-role"],
  [/\b(?:openai|chatgpt|product test\w*)\b/, "openai-product-testing-and-feedback"],
  [/\b(?:ai|artificial intelligence)\b/, { answer: "Isaac has tested ChatGPT products before launch, taught educators in Taiwan, and scored state governments on readiness. He now works in operations at Summation, an AI company.", source: work }],
  [/\b(?:research\w*|data|analy\w*)\b/, { answer: "Isaac scored U.S. states and territories on AI readiness with the Council of State Governments, and did 17 in-depth interviews for a thesis on local journalism.", source: work }],
  [/\b(?:work\w*|projects?|portfolio|case stud\w+|experience|done)\b/, { answer: "Isaac’s work spans AI, public policy, education, and communications. The Work page has the full case studies.", source: work }, true],
  [/\b(?:who|about|bio\w*|background|isaac)\b/, "bio", true],
];

const COMMON = new Set("a about an and any are as at be been by can could did do does ever for from get give has have he help her him his how i in is isaac isaac's it its like made me more most much my not of on or our please say show some tell than that the their them there these they this to up us was we were what what's when where which who why will with work would you your".split(" "));

const published = (id: string): BriefAnswer => {
  const chunk = getKnowledgeChunks().find((entry) => entry.id === id);
  return { answer: PUBLISHED_BRIEFS[id], source: chunk?.url ? { id, title: chunk.title, url: chunk.url } : undefined };
};

/** The words that say what a question is really about. */
const specifics = (question: string) => question.split(/[^a-z0-9]+/).filter((word) => word.length > 3 && !COMMON.has(word));

/** Finds a project that uses the visitor's own words, without the broad synonyms the full search relies on. */
const mentionedIn = (question: string) => {
  const terms = specifics(question);
  if (!terms.length) return null;
  const scored = getKnowledgeChunks().filter((chunk) => PUBLISHED_BRIEFS[chunk.id]).map((chunk) => {
    const words = new Set(`${chunk.title} ${chunk.content}`.toLowerCase().split(/[^a-z0-9]+/));
    return { id: chunk.id, hits: terms.filter((term) => words.has(term)).length };
  }).sort((a, b) => b.hits - a.hits)[0];
  return scored && scored.hits / terms.length > 0.5 ? scored.id : null;
};

/** A short answer from published work, for when the model is unavailable. */
export const buildBriefAnswer = (question: string, intent: AssistantIntent, projectId?: string): BriefAnswer => {
  const text = question.toLowerCase().replace(/[’]/g, "'");
  if (intent === "contact") return { answer: "The best way to reach Isaac is by email at isaaciseiler@gmail.com." };
  if (intent === "availability") return { answer: "The site doesn’t say, so it’s best to ask Isaac directly at isaaciseiler@gmail.com." };
  if (intent === "comparison") return { answer: "Each project has its own case study on the Work page, so you can read them side by side.", source: work };
  if (intent === "biography") return published("bio");
  // "What did it find?" means the project on screen, unless the question names another subject.
  const onScreen = projectId && PROJECT_BRIEFS.has(projectId) ? projectId : null;
  const pointsAt = /\b(?:this|that|it|its|here|they|the project|results?|findings?|outcomes?)\b/.test(text);
  for (const [pattern, reply, broad] of TOPICS) {
    if (!pattern.test(text)) continue;
    if (onScreen && broad && pointsAt) return published(onScreen);
    const mentioned = broad ? mentionedIn(text) : null;
    if (mentioned) return published(mentioned);
    // "Is Isaac a good cook?" is about Isaac, but a bio wouldn't answer it.
    if (broad && specifics(text).some((word) => !pattern.test(word))) return NOT_COVERED;
    return typeof reply === "string" ? published(reply) : reply;
  }
  if (onScreen && pointsAt) return published(onScreen);
  const mentioned = mentionedIn(text);
  return mentioned ? published(mentioned) : NOT_COVERED;
};
