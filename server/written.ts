import { aiIndexStates } from "../src/lib/aiStateGovIndex.js";
import { OTHER_JOBS, otherRoles } from "../src/lib/resume.js";
import { wantsToWrite } from "../src/lib/wantsToWrite.js";
import type { AssistantIntent } from "./assistant.js";
import { albumAsked, articleAsked, pageAsked, recordAsked } from "./link-previews.js";
import { PERSONAL_FACTS } from "./personal-facts.js";
import { publicKnowledge } from "./public-knowledge.js";

/** Answers written ahead of time. The hosted chat uses them when the AI is off. The chat on a visitor's computer uses them first,
 * because a small model mixes facts up. Nothing here needs a server. */
export type BriefAnswer = { answer: string; source?: { id: string; title: string; url: string };
  /** The question has nothing in it that this leaves out, so no model needs to look at it. */
  sure?: boolean };

const work = { id: "work", title: "Work", url: "/work" };
const about = { id: "about", title: "About", url: "/about" };

/** Without the AI there are only set replies, so each has a few versions. The same question gets another one the next time. */
const pick = (options: string[], turn: number) => options[Math.max(0, turn) % options.length];

/** Said plainly, instead of answering a different question. */
const UNKNOWN = [
  "I don’t know that one, and I’d rather not make it up.",
  "That one’s beyond me, sorry.",
  "No idea. I only know what’s on the site.",
];
/** Not a question at all, as far as anyone can tell. */
const PUZZLED = [
  "You lost me there. Say it another way?",
  "Not sure what to do with that one.",
];
export const isUnknown = (answer: string) => UNKNOWN.includes(answer);
export const isPuzzled = (answer: string) => PUZZLED.includes(answer);
/** Asks what the chat makes of something, not what happened. */
export const asksForView = (question: string) => /\b(?:most|best|biggest|greatest|hardest|toughest|strongest|worst|better|favou?rite|significant|important|impressive|interesting|unusual|unique|notable|special|proud\w*|matters?|worth|big deal|stands? out|different|overrated|underrated|opinion|think|should|would|why|more of an?)\b/i.test(question);

/** Words that could be a question: it asks something, or it names Isaac. */
const asksSomething = (question: string) => /\?|\b(?:who|what|whats|when|where|which|why|how|is|are|was|does|do|did|can|could|has|have|will|would|tell|show|isaac|he|his|him|they|their)\b/i.test(question);
const notCovered = (question: string, turn: number): BriefAnswer => ({ answer: pick(asksSomething(question) ? UNKNOWN : PUZZLED, turn) });

/** "What else?" gets something new about the work, never something the visitor has already been told. */
const wantsMore = (text: string) => /^(?:(?:ok(?:ay)?|cool|nice|and|so|wow|great)\W+)*(?:(?:what|anything|something|who|where|tell me something) else|(?:tell|show|give) me (?:some )?more|more|go on|keep going|continue|and then|what next|another(?: one)?|next)\b(?:\W+(?:about (?:isaac|him|them|that)|did (?:he|isaac|they) do|has (?:he|isaac) (?:done|worked on)|is there|please|can you tell me))*\W*$/.test(text);
const MORE = ["openai-product-testing-and-feedback", "congressional-office-setup-100-day-report", "artificial-intelligence-in-state-government-index", "fulbright-focus-group-sponsored-by-openai", "senior-thesis-local-journalism", "boehringer-cares-foundation-rebrand-strategy-shift", "current-role"];
const somethingNew = (told: string): BriefAnswer => {
  const next = MORE.find((id) => !told.includes(PUBLISHED_BRIEFS[id]));
  return next ? published(next) : { answer: "That’s most of the big ones. Isaac takes photos too, and they’re worth a scroll.", source: { id: "photos", title: "Photos", url: "/photos" } };
};

/** Small talk, when the AI is off. */
const CHAT: Array<[pattern: RegExp, replies: string[]]> = [
  [/^(?:hi+|hey+|hello+|hiya|howdy|yo|sup|greetings|good (?:morning|afternoon|evening))(?: (?:there|again|isaac|everyone|all))?$/, ["Hey! What’s on your mind?", "Hi again!", "Hello, hello."]],
  [/^(?:(?:hi|hey|hello) )?(?:how are you|how's it going|how are things|what's up|whats up)(?: (?:doing|today))*$/, ["Pretty good, for a chat box on a website. You?", "Can’t complain. How about you?"]],
  [/^(?:(?:i'm |im |pretty |doing )*(?:good|great|fine|well|ok|okay|not bad))(?: (?:thanks|thank you|and you|you))*$/, ["Glad to hear it. So, what brings you here?", "Good, good. Ask me anything."]],
  [/^(?:what|huh|what do you mean|what does that mean|what are you (?:saying|talking about)|i don't (?:get it|understand))$/, ["Sorry, that wasn’t clear. Ask me another way? I know Isaac’s work, photos, and music best."]],
  [/^(?:thanks|thank you|thx|ty|cheers)(?: (?:so much|a lot|very much|again))?$/, ["Any time!", "Of course."]],
  [/^(?:help|what can (?:you do|i ask)(?: you)?)$/, ["Ask about Isaac’s work, photos, or music, or just say hi. You can also send Isaac a note from here."]],
  [/\bwho(?:'s| is) this$|\bwho am i (?:talking|speaking|chatting) (?:to|with)\b|\b(?:who are you|what are you|are you (?:a |an )?(?:bot|ai|real|human|person|robot|isaac|chatgpt))\b/, ["I’m the chat on Isaac’s site. Not Isaac, not human, but I’ve read everything here."]],
  [/\b(?:tell me|know|got) (?:me )?(?:a |any )?(?:good )?jokes?\b/, ["I asked a records shop for something with no filler. They sold me a very short album.", "Why did the playlist see a therapist? Too much history with its old tracks."]],
  [/^(?:lol|haha+|ha|nice|cool|wow|awesome|neat|great|amazing|love (?:it|this|that))$/, ["Right?", "I thought so too."]],
  [/\bcongrat\w*|\bmazel tov\b/, ["Thank you! Isaac did the work, I’m just here for the confetti.", "I’ll pass it on. Thank you!"]],
  [/\b(?:love|like|nice|cool|beautiful|great) (?:this |the |your |isaac's )*(?:site|website|design)\b/, ["Thank you! I live here, so I’m biased, but I agree."]],
  [/^(?:bye|goodbye|see you|see ya|good night)$/, ["Thanks for stopping by!"]],
];
export const smallTalk = (question: string, turn = 0): string | null => {
  const text = question.toLowerCase().replace(/[’]/g, "'").replace(/[^a-z\s']/g, " ").replace(/\s+/g, " ").trim();
  const match = CHAT.find(([pattern]) => pattern.test(text));
  return match ? pick(match[1], turn) : null;
};

export const PUBLISHED_BRIEFS: Record<string, string> = {
  bio: "Isaac works in operations at Summation, an AI company, and has also worked in public policy, education, research, and journalism. He is based in Seattle, WA.",
  "current-role": "Isaac works in operations at Summation, a Seattle-area AI company that shows enterprise teams what changed in their business, why, and what to do next.",
  "artificial-intelligence-in-state-government-index": "Isaac designed a benchmark with 15 criteria for how ready U.S. states and territories are for AI, published with the Council of State Governments. Most scored below 50 out of 100.",
  "congressional-office-setup-100-day-report": "As communications director, Isaac helped launch a new congressional office, built its local-to-national press network, and led its 100 Day Report.",
  "senior-thesis-local-journalism": "For a senior thesis, Isaac studied local journalism in Australia, building and analyzing an original dataset from 17 in-depth interviews.",
  "fulbright-focus-group-sponsored-by-openai": "Isaac pitched and led a six-session ChatGPT lab for 20 educators in Taiwan, then published a guide to nine use cases with OpenAI’s education team.",
  "boehringer-cares-foundation-rebrand-strategy-shift": "Isaac helped roll out the Boehringer Cares Foundation’s rebrand across its website and internal communications, and built its ongoing newsletter.",
  "openai-product-testing-and-feedback": "Isaac was in the first ChatGPT Lab cohort, testing ChatGPT products before launch and sharing feedback and stories from real use.",
};

const PROJECT_BRIEFS = new Set(Object.keys(PUBLISHED_BRIEFS).filter((id) => id !== "bio" && id !== "current-role"));

/** The published project a visitor is looking at, or nothing for any other value. */
export const projectOnScreen = (value: unknown) => {
  if (typeof value !== "string" || !PROJECT_BRIEFS.has(value)) return null;
  return publicKnowledge.find((chunk) => chunk.id === value) ?? null;
};

const leading = [...aiIndexStates].sort((a, b) => b.compositeScore - a.compositeScore).slice(0, 5).map(({ state, compositeScore }) => `${state} (${Math.round(compositeScore)})`);
const TOP_STATES = `${leading[0]} came out on top, then ${leading.slice(1, -1).join(", ")}, and ${leading[leading.length - 1]}. Scores are out of 100.`;

/** No card: no page lists these. */
const [assisting, consulting, reporting, turnout] = otherRoles.map(({ said }): BriefAnswer => ({ answer: said }));

/** The chat's own opinions, for when the big AI isn't there to have them. Each rests on facts the site has, and says it is a view. */
const PICKS = "best|biggest|greatest|strongest|favou?rite|most \\w+|significant|important|impressive";
const TEAM: [RegExp, string, string] = [/\b(?:would|could|might|can)\b.*\b(?:good|best|strong|great|fit|bring|add|do|help|useful)\b.*\b(?:teams?|start-?ups?|company)\b/, "I’d put him where the work is new and nobody owns it yet. He was a congressional office’s first staff member, and he pitched and led his own AI program for educators in Taiwan.", "current-role"];
const POLICY_OR_TECH: [RegExp, string, string] = [/\b(?:policy|politics|government|comms|communications)\b.*\bor\b.*\b(?:tech\w*|ai|product)\b|\b(?:tech\w*|ai|product)\b.*\bor\b.*\b(?:policy|politics|government|comms|communications)\b/, "Both, and I’d say the overlap is the point. He ran communications for a congressional office, then scored 56 governments on AI, and now works at an AI company.", "current-role"];
/** How Isaac votes is Isaac's to say. What he worked on is a fair question, so it isn't caught here. */
const PRIVATE_POLITICS = /\b(?:he|isaac)(?: \w+){0,2} vot(?:e|es|ed|ing)\b|\b(?:is|was) (?:he|isaac) (?:an? |more |really |actually )*(?:democrat|republican|liberal|conservative|progressive|socialist|libertarian|left|right)(?:ic|-?wing)?\b|\b(?:his|isaac's) (?:own |personal )?(?:politics|party|political (?:views?|party|beliefs?|leanings?|affiliation|opinions?))\b/;
/** Questions the AI kept getting wrong, whatever it was told. These answers come first wherever the chat runs, and the AI is never asked. */
export const settledAnswer = (question: string, told = ""): BriefAnswer | undefined => {
  const text = question.toLowerCase().replace(/[’]/g, "'");
  if (!namesIsaac(text)) return undefined;
  if (PRIVATE_POLITICS.test(text)) return { answer: "That one’s Isaac’s to answer. I just work here.", sure: true };
  const view = [TEAM, POLICY_OR_TECH].find(([pattern, answer]) => pattern.test(text) && !told.includes(answer));
  return view && { ...published(view[2]), answer: view[1], sure: true };
};
const VIEWS: Array<[pattern: RegExp, answer: string, id: string]> = [
  [new RegExp(`\\b(?:${PICKS})\\b.*\\b(?:coverage|press|headlines?|news|media|stor(?:y|ies))\\b(?!.*\\b(?:thesis|interview\\w*|journalists?)\\b)`), "I’d say the child labor story. The New York Times, Reuters and MSNBC all covered it, and it ran alongside a bipartisan bill to raise the penalties.", "congressional-office-setup-100-day-report"],
  [new RegExp(`\\b(?:${PICKS})\\b(?: \\w+)? (?:projects?|case study|thing (?:he|isaac)(?:'s| has)? (?:done|did|made|built|worked on))\\b|\\b(?:which|what) project should i\\b`), "My pick is the Taiwan lab. He saw a gap, pitched OpenAI on filling it, led all six sessions, and turned what came out of them into a published guide.", "fulbright-focus-group-sponsored-by-openai"],
  [/\b(?:hardest|toughest|most (?:difficult|challenging)) (?:projects?|jobs?|roles?|things?|work)\b/, "My read is the congressional office. It started with no staff and no press list, and had teams working in Washington and West Michigan in less than two months.", "congressional-office-setup-100-day-report"],
  [/\bwhy\b.*\b(?:index|benchmark)\b.*\b(?:matters?|important|significant)\b|\bwhy (?:does|do|is|should)\b.*\b(?:state ai|ai) (?:index|benchmark)\b/, "Because the rules are ahead of the people, I’d say. 68% of the governments he scored have public guidance for employees, and only 30% show any training.", "artificial-intelligence-in-state-government-index"],
  [/\bwhat(?:'s| is| makes)\b.*\b(?:isaac|him|he)\b.*\b(?:different|unique|special|stand out|interesting)\b/, "I’d say it’s the mix. He has run press for a congressional office, taught AI to educators in Taiwan, and scored 56 governments on how they use it.", "current-role"],
];

// Checked in order. A string points to a published brief. A broad topic gives way to a project that matches better.
const TOPICS: Array<[pattern: RegExp, reply: BriefAnswer | string, broad?: boolean]> = [
  [/\b(?:speaks?|know|fluent|languages?|bilingual)\b.*\b(?:mandarin|chinese|languages?|speaks?)\b/, { answer: "No idea, but he did spend a Fulbright year in Taiwan." }],
  // The jobs the résumé leaves out.
  [/\b(?:(?:head )?teaching assistant|(?:a|the|head) ta)\b/, assisting],
  [/\bisaac seiler strategies\b|\bconsult(?:ancy|ing|ant)\b|\bdamikolas\b|\btustin\b|\b(?:own|start\w*|found\w*) (?:a |his own |any )?(?:company|business|firm)\b/, consulting],
  [/\b(?:(?:write|writing|wrote|report\w*) (?:for )?)?student life\b|\bstaff writer\b|\b(?:student|campus|college|school) (?:newspaper|paper|reporter|journalist)\b/, reporting],
  [/\bprogressive turnout(?: project)?\b|\bturnout project\b/, turnout],
  [/\b(?:scholten(?:'s)? (?:for congress|campaign)|(?:political|congressional|election) campaigns?)\b/, { answer: "In 2022, Isaac worked in communications at the DCCC, which backs Democrats running for the U.S. House.", source: about }],
  [/\bscholten\b/, "congressional-office-setup-100-day-report"],
  [/\b(?:other|all(?: of)?(?: the| his)?) (?:jobs?|roles?)\b|\b(?:jobs?|roles?)\b.*\b(?:not|aren't|isn't|left off|missing)\b.*\br[eé]sum[eé]\b/, { answer: OTHER_JOBS }],
  [/^(?=.*\b(?:states?|governments?|index|benchmark)\b).*\b(?:highest|leading|rank(?:ed|s|ings?)?|most (?:ready|prepared)|(?:scor\w*|did) best|(?:top|best)(?: \w+)? (?:states?|governments?|scor\w*))\b/, { answer: TOP_STATES, source: { id: "artificial-intelligence-in-state-government-index", title: "Mapping the Rise of AI Across State Government", url: "/projects/artificial-intelligence-in-state-government-index" } }],
  [/\bhow old\b|\b(?:isaac's|his|their) age\b|\bwhat age\b/, { answer: "I don’t have a birthday, but I can guess. The college thesis was finished in 2025, so somewhere in the early to mid twenties." }],
  [/\b(?:republican|democrat|vote[sd]?|politic(?:s|al (?:views?|party))|girlfriend|boyfriend|single|married|dating|religio\w*)\b/, { answer: "That one’s Isaac’s to answer. I just work here." }],
  [/\b(?:insecur\w*|weakness\w*|worst|afraid|scared|fears?|regrets?|secrets?|embarrass\w*|ashamed|anxious|lonely|happy|sad|cry|cries|salary|rich|money|therap\w*)\b/, { answer: "Isaac hasn’t confided in the website about that. You’d have to ask him in person." }],
  [/^(?!.*\b(?:thesis|report|guide|articles?)\b).*\b(?:read(?:s|ing)?|books?|goodreads)\b/, { answer: "Isaac keeps a reading list on Goodreads." }],
  [/\b(?:hobb(?:y|ies)|for fun|free time|spare time|outside (?:of )?work)\b/, { answer: "Going by this site: travelling with a camera, and a lot of records. Kelela, Cleo Sol, and Lucky Daye all made the homepage.", source: { id: "photos", title: "Photos", url: "/photos" } }],
  [/\b(?:nice|cool|smart|funny|fun|a good person)\W*$/, { answer: "I’m biased, but a Truman Scholar who flies to Taiwan to teach AI and comes back with good photos? I’d get coffee with him." }],
  [/\b(?:photos?|photograph\w*|pictures?|camera|travel\w*)\b/, { answer: "Isaac takes photos too. The albums run from New Zealand to Portugal, and you can browse them all on the Photos page.", source: { id: "photos", title: "Photos", url: "/photos" } }],
  [/\b(?:music|albums?|songs?|artists?|bands?|listen\w*|records)\b/, { answer: "Isaac keeps a stack of favorite records on the site, with Cleo Sol, Kelela, Doja Cat, and Lucky Daye in it. Flip through them near the end of the homepage." }],
  [/\b(?:awards?|honors(?! (?:thesis|research))|scholarships?|truman|rhodes)\b/, { answer: "Isaac was a Fulbright Scholar in Taiwan, won the Truman Scholarship in 2024, and was a Rhodes Scholarship finalist in 2025.", source: about }],
  [/\b(?:go|went) to (?:school|college|university)\b|\b(?:college|degrees?|majored|washu|alma mater)\b|\b(?:he|isaac|they) study\b(?! mode)|\b(?:his|their|isaac's) education\b(?! work)/, { answer: "Isaac graduated summa cum laude from Washington University in St. Louis, with a senior thesis on AI and local journalism in Australia.", source: about }],
  [/\bbefore summation\b|\b(?:past|previous|earlier) (?:jobs?|roles?|work|experience)\b|\bworked (?:with|for|at)\W*$/, { answer: "Before Summation, Isaac was a Fulbright Scholar in Taiwan and tested ChatGPT products with OpenAI. Earlier came Boehringer Ingelheim and the U.S. House.", source: about }],
  [/\b(?:live|lives|living|located|based|hometown)\b/, { answer: "Isaac is based in Seattle, WA.", source: about }],
  [/\b(?:accomplish\w*|achieve\w*|proud\w*|impressive)\b/, { answer: "A few stand out: being a congressional office’s founding staffer, leading a ChatGPT lab for educators in Taiwan, and scoring 56 U.S. states and territories on AI.", source: work }],
  [/\b(?:leaders?|leadership|manage[ds]?|manager|teams?)\b/, { answer: "Isaac led a ChatGPT lab for 20 educators in Taiwan, and ran communications as a congressional office’s founding staffer.", source: work }],
  [/\b(?:strengths?|strongest|skills?|good at|best at|hire|qualified|qualifications)\b/, { answer: "Isaac’s strengths are strategy, communications, research, and writing, along with a hands-on understanding of AI. The projects show each one at work.", source: work }],
  [/\blocal (?:ai|llms?|models?|language models?)\b|\balign(?:ment|ed)\b|\b(?:interface|ui|ux) design\b|\binterest(?:s|ed in)\b/, { answer: "Isaac is most interested in interface design, local AI models and model alignment.", source: about }],
  [/\bdev ?day\b|\baltman\b/, { answer: "OpenAI’s community team invited Isaac to DevDay in San Francisco on September 29, 2026. He talked about education and AI with Sam Altman, with a group of other students and people in education from across the United States and the world.", source: { id: "openai-product-testing-and-feedback", title: "Helping Shape OpenAI's Products Before Launch", url: "/projects/openai-product-testing-and-feedback" } }],
  [/\b(?:taiwan|fulbright|teach\w*|educat\w*|classrooms?)\b/, "fulbright-focus-group-sponsored-by-openai"],
  [/\b(?:congress\w*|capitol|press|100 day)\b/, "congressional-office-setup-100-day-report"],
  [/\b(?:states?|governments?|benchmark|index)\b/, "artificial-intelligence-in-state-government-index"],
  [/\b(?:thesis|journalis\w*|australia\w*)\b/, "senior-thesis-local-journalism"],
  [/\b(?:boehringer|rebrand\w*|newsletter)\b/, "boehringer-cares-foundation-rebrand-strategy-shift"],
  [/\b(?:summation|current(?:ly)?|now|today|job)\b/, "current-role"],
  [/\b(?:openai|chatgpt|product test\w*)\b/, "openai-product-testing-and-feedback"],
  [/\b(?:ai|artificial intelligence)\b/, { answer: "Isaac has tested ChatGPT products before launch, taught educators in Taiwan, and scored state governments on readiness. These days it’s operations at Summation, an AI company.", source: work }],
  [/\b(?:research\w*|data|analy\w*)\b/, { answer: "Isaac scored U.S. states and territories on AI readiness with the Council of State Governments, and did 17 in-depth interviews for a thesis on local journalism.", source: work }],
  [/\b(?:work\w*|projects?|portfolio|case stud\w+|experience|done)\b/, { answer: "Isaac’s work spans AI, public policy, education, and communications. The Work page has the full case studies.", source: work }, true],
  [/\b(?:who|about|bio\w*|background|isaac)\b/, "bio", true],
];

const COMMON = new Set("a about an and any are as at be been by can could did do does ever for from get give has have he help her him his how i in is isaac isaac's it its like made me more most much my not of on or our please say show some tell than that the their them there these they this to up us was we were what what's when where which who why will with work worked works working project projects would you your".split(" "));

const published = (id: string): BriefAnswer => {
  const chunk = publicKnowledge.find((entry) => entry.id === id);
  return { answer: PUBLISHED_BRIEFS[id], source: chunk?.url ? { id, title: chunk.title, url: chunk.url } : undefined };
};

/** The words that say what a question is really about. */
export const specifics = (question: string) => question.split(/[^a-z0-9]+/).filter((word) => word.length > 3 && !COMMON.has(word));

/** Words any project could use. Alone, they name none of them: "How was this website built?" isn't about a rebrand. */
const GENERIC = new Set("website site page built build building made create created creating help helped launch launched ongoing across internal communications series using used start started team work".split(" "));

/** Finds a project the visitor's own words name: its title, its place, its skills. A word that only turns up somewhere in its text proves nothing. */
const mentionedIn = (question: string) => {
  const terms = specifics(question);
  if (terms.every((term) => GENERIC.has(term))) return null;
  const scored = publicKnowledge.filter((chunk) => PUBLISHED_BRIEFS[chunk.id]).map((chunk) => {
    const words = new Set([chunk.title, PUBLISHED_BRIEFS[chunk.id], ...(chunk.metadata?.skills ?? [])].join(" ").toLowerCase().split(/[^a-z0-9]+/));
    return { id: chunk.id, hits: terms.filter((term) => words.has(term)).length };
  }).sort((a, b) => b.hits - a.hits)[0];
  return scored && scored.hits / terms.length > 0.5 ? scored.id : null;
};

/** Words that ask for no particular detail, so an answer that skips them has skipped nothing. */
const LOOSE = new Set("exactly really actually currently these days main biggest greatest most best kind sort spend spent time during over while there then going some anything things thing stuff involve involved role quickly briefly short know hear heard learn curious wondering please thanks hello person life far across".split(" "));
/** True when the rest of a question, past the words an answer was picked for, asks for nothing more. */
const askedNoMore = (text: string, pattern: RegExp) => pattern.source.startsWith("^(?=") || !specifics(text.replace(new RegExp(pattern.source, "g"), " ")).some((word) => !LOOSE.has(word));
/** Guesses about how Isaac feels or is. "Are you happy?" asks the chat instead. */
const FEELINGS = /\b(?:insecur|nice\|cool)/;
/** "What is AI alignment?" is about the world, not about Isaac. */
export const asksMeaning = (text: string) => /^(?:what(?:'s| is| are)|define|explain|how do(?:es)?)\b/.test(text) && !namesIsaac(text);
export const namesIsaac = (text: string) => /\b(?:isaac(?:'s)?|he|his|him|they|their|them)\b/.test(text);

/** What to say when the site doesn't cover it. */
export const unknownAnswer = (turn: number) => pick(UNKNOWN, turn);

/** A short answer from published work, for when the model is unavailable. */
export const buildBriefAnswer = (question: string, intent: AssistantIntent, projectId?: string, turn = 0, told = "", wanted = pageAsked(question, [], projectId)): BriefAnswer => {
  const text = question.toLowerCase().replace(/[’]/g, "'").trim();
  if (wantsMore(text)) return { ...somethingNew(told), sure: true };
  const settled = settledAnswer(text, told);
  if (settled) return settled;
  const personal = PERSONAL_FACTS.find(({ asks }) => asks.test(text));
  if (personal) return { answer: personal.answer, sure: true };
  if (wantsToWrite(text)) return { answer: pick(["Happy to pass that on to Isaac.", "Sure, I can get a note to Isaac."], turn), sure: true };
  const album = albumAsked(text);
  if (album) return { answer: pick([`${album.location} is in there. Here’s the album.`, `Yes, there’s a whole ${album.location} album.`], turn), source: { id: "photos", title: "Photos", url: "/photos" }, sure: true };
  const article = articleAsked(text);
  if (article) return { answer: `Here’s one from ${article.site}.`, source: published("congressional-office-setup-100-day-report").source, sure: true };
  const record = recordAsked(text);
  if (record) return { answer: `${record.artist} is in the stack of records on the homepage, so I’d say that’s a yes.`, sure: true };
  if (wanted === "which") return { answer: "Which page? There’s Work, About, Photos, and the homepage.", sure: true };
  if (wanted) return { answer: pick([`Here’s ${wanted.name}.`, `Sure, here’s ${wanted.name}.`, `Here you go: ${wanted.name}.`], turn), sure: true };
  const view = (namesIsaac(text) || asksForView(text)) && VIEWS.find(([pattern]) => pattern.test(text));
  if (view) return { ...published(view[2]), answer: view[1], sure: !told.includes(view[1]) };
  if (/\blinkedin\b/.test(text)) return { answer: "Isaac’s on LinkedIn. Say hi there, or send a note from here.", sure: true };
  if (/\bgithub\b/.test(text)) return { answer: "Here’s Isaac’s GitHub.", sure: true };
  if (intent === "availability") return { answer: "I don’t know if he’s looking. Isaac works at Summation now, but it never hurts to ask him.", sure: namesIsaac(text) };
  if (intent === "comparison") return { answer: "Each project has its own case study on the Work page, so you can read them side by side.", source: work, sure: namesIsaac(text) || /\bprojects?\b/.test(text) };
  if (intent === "biography") return { ...published("bio"), sure: askedNoMore(text, /\b(?:who is|about isaac|background|bio(?:graphy)?|what does isaac do|current work|isaac)\b/) };
  // "What did it find?" means the project on screen, unless the question names another subject.
  const onScreen = projectId && PROJECT_BRIEFS.has(projectId) ? projectId : null;
  const pointsAt = /\b(?:this|that|it|its|here|they|the project|results?|findings?|outcomes?)\b/.test(text);
  for (const [pattern, reply, broad] of TOPICS) {
    if (!pattern.test(text)) continue;
    if (onScreen && broad && pointsAt) return { ...published(onScreen), sure: askedNoMore(text, pattern) };
    const mentioned = broad ? mentionedIn(text) : null;
    if (mentioned) return published(mentioned);
    // "Is Isaac a good cook?" is about Isaac, but a bio wouldn't answer it.
    if (broad && specifics(text).some((word) => !pattern.test(word))) return notCovered(question, turn);
    const sure = askedNoMore(text, pattern) && !asksMeaning(text) && (namesIsaac(text) || !FEELINGS.test(pattern.source));
    return { ...(typeof reply === "string" ? published(reply) : reply), sure };
  }
  if (onScreen && pointsAt) return published(onScreen);
  const mentioned = mentionedIn(text);
  return mentioned ? published(mentioned) : notCovered(question, turn);
};
