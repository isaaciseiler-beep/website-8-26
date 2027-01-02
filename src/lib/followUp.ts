import { READY, type Ready } from "./aboutTalk";
import type { LinkPreview } from "./chatClient";
import type { LiveName } from "./live";
import { ASKED_PROJECTS, GENERAL, LEADS, linked, plain, projectAsks } from "./suggestions";

/**
 * What someone would ask next, for each question, the best one first. It picks up something in the answer they just read and goes a step deeper.
 * When these are used up, the questions that follow from them come next, then the rest of the project, and only then another project.
 */
const NEXT: Record<string, string[]> = {
  // Congress
  "How did Isaac launch a House office?": ["How did Isaac build a House press network?", "What did Isaac’s Congress report show?", "What did Isaac do on a House campaign?"],
  "How did Isaac build a House press network?": ["How does Isaac pitch political reporters?", "How did Isaac handle the child labor story?", "Which Michigan outlets did Isaac work with?"],
  "What did Isaac do on a House campaign?": ["How did Isaac launch a House office?"],
  "How did Isaac handle the child labor story?": ["How did Isaac pitch the child labor story?", "What followed Isaac’s child labor pitch?", "Who covered Isaac’s child labor story?"],
  "Who covered Isaac’s child labor story?": ["How did Isaac pitch the child labor story?", "What followed Isaac’s child labor pitch?", "What national press did Isaac secure?"],
  "How did Isaac pitch the child labor story?": ["What followed Isaac’s child labor pitch?", "Who covered Isaac’s child labor story?", "How does Isaac pitch political reporters?"],
  "What followed Isaac’s child labor pitch?": ["How did Isaac work with the other party?", "What national press did Isaac secure?"],
  "What national press did Isaac secure?": ["How did Isaac build a House press network?", "How does Isaac pitch political reporters?", "Which Michigan outlets did Isaac work with?"],
  "How does Isaac pitch political reporters?": ["How did Isaac pitch the child labor story?", "Which Michigan outlets did Isaac work with?", "What national press did Isaac secure?"],
  "Which Michigan outlets did Isaac work with?": ["What national press did Isaac secure?", "How does Isaac pitch political reporters?"],
  "How did Isaac work with the other party?": ["How did Congress recognize Isaac?", "What did Isaac’s Congress report show?"],
  "What did Isaac’s Congress report show?": ["How did Isaac build his Congress report?", "How did Congress recognize Isaac?"],
  "How did Isaac build his Congress report?": ["How did Congress recognize Isaac?", "How did Isaac launch a House office?"],
  "How did Congress recognize Isaac?": ["What did Isaac’s Congress report show?", "How did Isaac launch a House office?"],
  // State AI benchmark
  "What did Isaac’s state AI benchmark find?": ["Which states lead Isaac’s AI benchmark?", "What AI gaps did Isaac find in states?", "How did Isaac score state AI readiness?"],
  "How did Isaac score state AI readiness?": ["What backs Isaac’s state AI scores?", "What did Isaac’s state AI benchmark find?"],
  "Which states lead Isaac’s AI benchmark?": ["Did Isaac find richer states lead on AI?", "How did Isaac score each state on AI?"],
  "What AI gaps did Isaac find in states?": ["What AI advice did Isaac give states?", "Did Isaac find richer states lead on AI?"],
  "Did Isaac find richer states lead on AI?": ["What AI gaps did Isaac find in states?", "Which states lead Isaac’s AI benchmark?"],
  "Who published Isaac’s state AI benchmark?": ["What AI advice did Isaac give states?", "Where is Isaac’s state AI data?"],
  "What AI advice did Isaac give states?": ["Who published Isaac’s state AI benchmark?", "What AI gaps did Isaac find in states?"],
  "How did Isaac score each state on AI?": ["Which states lead Isaac’s AI benchmark?", "How did Isaac score state AI readiness?"],
  "What backs Isaac’s state AI scores?": ["Where is Isaac’s state AI data?", "How did Isaac score each state on AI?"],
  "Where is Isaac’s state AI data?": ["How did Isaac score state AI readiness?", "Who published Isaac’s state AI benchmark?"],
  "Can I guess Isaac’s top AI states?": ["Which states lead Isaac’s AI benchmark?", "How did Isaac score state AI readiness?"],
  // Taiwan
  "How did Isaac teach AI in Taiwan?": ["Who joined Isaac’s AI sessions in Taiwan?", "How did Isaac pitch OpenAI on Taiwan?", "How did Isaac adapt his AI sessions?"],
  "How did Isaac pitch OpenAI on Taiwan?": ["How did Isaac teach AI in Taiwan?", "Who joined Isaac’s AI sessions in Taiwan?"],
  "Who joined Isaac’s AI sessions in Taiwan?": ["How did Isaac win over AI skeptics?", "How did Isaac adapt his AI sessions?"],
  "How did Isaac adapt his AI sessions?": ["What did Isaac learn from teaching AI?", "Which AI teaching ideas did Isaac publish?"],
  "Which AI teaching ideas did Isaac publish?": ["What was Isaac’s AI workshop about?", "How did Isaac teach AI in Taiwan?"],
  "What was Isaac’s AI workshop about?": ["What did Isaac learn from teaching AI?", "Where did Isaac get AI workshop examples?"],
  "Where did Isaac get AI workshop examples?": ["Who joined Isaac’s AI sessions in Taiwan?", "Which AI teaching ideas did Isaac publish?"],
  "What did Isaac learn from teaching AI?": ["How does Isaac make AI adoption last?", "How did Isaac win over AI skeptics?"],
  "How did Isaac win over AI skeptics?": ["How does Isaac make AI adoption last?", "How did Isaac adapt his AI sessions?"],
  "How does Isaac make AI adoption last?": ["Which AI teaching ideas did Isaac publish?", "What was Isaac’s AI workshop about?"],
  // Thesis
  "What did Isaac’s local news thesis find?": ["Why did Isaac find newsrooms can’t hire?", "Did Isaac find local news can be profitable?", "What did local journalists tell Isaac?"],
  "How did Isaac research local news?": ["How did Isaac protect his thesis sources?", "What did Isaac get wrong about local news?"],
  "Why did Isaac study Australia’s local news?": ["What did Isaac find could save local news?", "How did Isaac research local news?"],
  "What did local journalists tell Isaac?": ["Why did Isaac find newsrooms can’t hire?", "How did Isaac protect his thesis sources?", "Did Isaac find AI threatens local news?"],
  "How did Isaac protect his thesis sources?": ["What did local journalists tell Isaac?", "How did Isaac research local news?"],
  "Why did Isaac find newsrooms can’t hire?": ["Did Isaac find local news can be profitable?", "Did Isaac find AI threatens local news?"],
  "Did Isaac find local news can be profitable?": ["Did Isaac find Google helps newspapers?", "Did Isaac find public funding helps news?"],
  "Did Isaac find AI threatens local news?": ["Did Isaac find Google helps newspapers?", "What did local journalists tell Isaac?"],
  "Did Isaac find Google helps newspapers?": ["What did Isaac hear on Google’s news deals?", "Did Isaac find public funding helps news?"],
  "What did Isaac hear on Google’s news deals?": ["What did Isaac find could save local news?", "Did Isaac find public funding helps news?"],
  "Did Isaac find public funding helps news?": ["What did Isaac find could save local news?", "What did Isaac hear on Google’s news deals?"],
  "What did Isaac find could save local news?": ["Why did Isaac study Australia’s local news?", "Where can I read Isaac’s local news thesis?"],
  "What did Isaac get wrong about local news?": ["What did Isaac’s local news thesis find?", "Did Isaac find local news can be profitable?"],
  "What was Isaac’s honors thesis about?": ["What did Isaac’s local news thesis find?", "Why did Isaac study Australia’s local news?"],
  "Where can I read Isaac’s local news thesis?": ["How did Isaac research local news?", "What did Isaac’s local news thesis find?"],
  // ChatGPT Lab
  "What did Isaac do at ChatGPT Lab?": ["How would Isaac fix ChatGPT Study Mode?", "How would Isaac improve ChatGPT Pulse?", "Where did OpenAI feature Isaac’s work?"],
  "Where did OpenAI feature Isaac’s work?": ["How did Isaac use ChatGPT Study Mode?", "How did Isaac test ChatGPT Pulse?"],
  "Which ChatGPT uses did Isaac share?": ["How did Isaac help OpenAI reach students?", "How did Isaac use ChatGPT Study Mode?"],
  "How did Isaac use ChatGPT Study Mode?": ["How would Isaac fix ChatGPT Study Mode?", "How did Isaac test ChatGPT Pulse?"],
  "How would Isaac fix ChatGPT Study Mode?": ["How did Isaac use ChatGPT Study Mode?", "How would Isaac improve ChatGPT Pulse?"],
  "How did Isaac help OpenAI reach students?": ["Which ChatGPT uses did Isaac share?", "How would Isaac fix ChatGPT Study Mode?"],
  "How would Isaac improve ChatGPT Pulse?": ["How did Isaac test ChatGPT Pulse?", "How would Isaac fix OpenAI’s browser?"],
  "How did Isaac test ChatGPT Pulse?": ["How would Isaac improve ChatGPT Pulse?", "How did Isaac test OpenAI’s Atlas browser?"],
  "How did Isaac test OpenAI’s Atlas browser?": ["How would Isaac fix OpenAI’s browser?", "How did Isaac test ChatGPT group chats?"],
  "How would Isaac fix OpenAI’s browser?": ["How did Isaac test OpenAI’s Atlas browser?", "How did Isaac test ChatGPT group chats?"],
  "How did Isaac test ChatGPT group chats?": ["How would Isaac fix OpenAI’s browser?", "How would Isaac improve ChatGPT Pulse?"],
  "Did Isaac go to OpenAI’s DevDay?": ["What did Isaac see at OpenAI’s DevDay?", "What did Isaac do at ChatGPT Lab?"],
  "What did Isaac see at OpenAI’s DevDay?": ["Did Isaac go to OpenAI’s DevDay?", "What did Isaac do at ChatGPT Lab?"],
  "When did Isaac join ChatGPT Lab?": ["What did Isaac do at ChatGPT Lab?", "Which ChatGPT uses did Isaac share?"],
  // Rebrand
  "What was Isaac’s Boehringer rebrand role?": ["What did Isaac make for Boehringer?", "What did Isaac’s Boehringer work achieve?"],
  "What did Isaac make for Boehringer?": ["How did Isaac reach Boehringer staff?", "What did Isaac’s Boehringer work achieve?"],
  "How did Isaac work with brand designers?": ["What did Isaac make for Boehringer?", "What did Isaac’s Boehringer work achieve?"],
  "What did Isaac’s Boehringer work achieve?": ["How did Isaac reach Boehringer staff?", "What was Isaac’s Boehringer rebrand role?"],
  "How did Isaac reach Boehringer staff?": ["Did staff read Isaac’s company newsletter?", "What did Isaac’s Boehringer work achieve?"],
  "Did staff read Isaac’s company newsletter?": ["What did Isaac’s Boehringer work achieve?", "What did Isaac make for Boehringer?"],
  // No one project
  "Who is Isaac?": ["What does Isaac do at Summation?", "What is Isaac best at?"],
  "Where should I start with Isaac?": ["What is Isaac best at?", "What does Isaac’s career look like?"],
  "What does Isaac’s career look like?": ["How did Isaac launch a House office?", "What did Isaac do at ChatGPT Lab?"],
  "What has Isaac worked on?": ["What did Isaac’s state AI benchmark find?", "How did Isaac handle the child labor story?"],
  "What is Isaac best at?": ["What did Isaac’s state AI benchmark find?", "How did Isaac handle the child labor story?", "How did Isaac teach AI in Taiwan?"],
  "Where has Isaac taken photos?": ["How did Isaac teach AI in Taiwan?"],
  "Where did Isaac work?": ["How did Isaac launch a House office?", "What does Isaac do at Summation?"],
  "What other jobs has Isaac had?": ["What does Isaac’s career look like?", "How did Isaac launch a House office?"],
  "What did Isaac build in Congress?": ["How did Isaac build a House press network?", "What did Isaac’s Congress report show?"],
  "What did Isaac teach in Taiwan?": ["How did Isaac pitch OpenAI on Taiwan?", "How did Isaac win over AI skeptics?"],
  "How did Isaac rate states on AI?": ["Which states lead Isaac’s AI benchmark?", "What backs Isaac’s state AI scores?"],
  "What was Isaac’s journalism thesis about?": ["Why did Isaac find newsrooms can’t hire?", "Did Isaac find local news can be profitable?"],
  "What did Isaac study?": ["What was Isaac’s honors thesis about?", "What did Isaac’s local news thesis find?"],
  "What honors has Isaac received?": ["How did Isaac teach AI in Taiwan?", "How did Congress recognize Isaac?"],
  "What does Isaac do at Summation?": ["What does Isaac’s career look like?", "What is Isaac best at?"],
  "What makes Isaac’s website different?": ["Can my AI agent read Isaac’s site?", "How does Isaac’s website AI check facts?"],
  "Can my AI agent read Isaac’s site?": ["How does Isaac’s website AI check facts?", "What makes Isaac’s website different?"],
  "How does Isaac’s website AI check facts?": ["What makes Isaac’s website different?", "What did Isaac do at ChatGPT Lab?"],
};
/** Once a project runs out, the one with something in common comes next: reporters to newsrooms, teaching AI to who is ready for it. */
const BRIDGES: Record<string, string[]> = {
  "congressional-office-setup-100-day-report": ["What did local journalists tell Isaac?", "What did Isaac’s state AI benchmark find?"],
  "artificial-intelligence-in-state-government-index": ["How did Isaac teach AI in Taiwan?", "How did Isaac launch a House office?"],
  "fulbright-focus-group-sponsored-by-openai": ["What did Isaac do at ChatGPT Lab?", "What did Isaac’s state AI benchmark find?"],
  "senior-thesis-local-journalism": ["How did Isaac build a House press network?", "How did Isaac handle the child labor story?"],
  "openai-product-testing-and-feedback": ["How did Isaac teach AI in Taiwan?", "What did Isaac’s state AI benchmark find?"],
  "boehringer-cares-foundation-rebrand-strategy-shift": ["What did Isaac’s Congress report show?", "How did Isaac launch a House office?"],
};
/** What an answer already gave away, often in the picture under it, so asking would only repeat it. */
const TOLD: Record<string, string[]> = {
  "What did Isaac’s Boehringer work achieve?": ["Did staff read Isaac’s company newsletter?"],
  "What did Isaac do at ChatGPT Lab?": ["When did Isaac join ChatGPT Lab?"],
  "What did Isaac build in Congress?": ["How did Isaac launch a House office?"],
  "What did Isaac teach in Taiwan?": ["How did Isaac teach AI in Taiwan?", "Which AI teaching ideas did Isaac publish?", "Who joined Isaac’s AI sessions in Taiwan?"],
  "How did Isaac rate states on AI?": ["What did Isaac’s state AI benchmark find?", "How did Isaac score state AI readiness?", "Who published Isaac’s state AI benchmark?"],
  "What was Isaac’s journalism thesis about?": ["What did local journalists tell Isaac?", "What was Isaac’s honors thesis about?"],
  "Which states lead Isaac’s AI benchmark?": ["Can I guess Isaac’s top AI states?"],
  "Who is Isaac?": ["What does Isaac’s career look like?"],
  "Where did Isaac work?": ["What does Isaac’s career look like?"],
};

interface Entry { one: Ready; project?: string }
const entries = new Map<string, Entry>([
  ...READY.map(one => ({ one, project: undefined })), ...GENERAL.map(one => ({ one, project: undefined })),
  ...ASKED_PROJECTS.flatMap(project => projectAsks(project).map(one => ({ one, project }))),
].map(entry => [plain(entry.one.ask), entry]));
const entry = (ask: string) => entries.get(plain(ask));
const projectOf = (card?: LinkPreview) => ASKED_PROJECTS.find(id => card?.url.split(/[?#]/)[0] === `/projects/${id}`);

const SMALL = new Set("a an and are as at be been but by can did do does for from had has have he him his how i if in into is isaac it its me more my of on one or other so some than that the their them then there they this to too was were what when where which who why will with would you your".split(" "));
/** The words that carry meaning, with their endings off. */
const gist = (text: string) => new Set(text.toLowerCase().replace(/[’']s?\b/g, "").split(/[^a-z0-9]+/).filter(word => word.length > 1 && !SMALL.has(word)).map(word => word.length > 4 ? word.replace(/(?:ies|ied|y)$/, "i").replace(/(?:ing|ed|es|s)$/, "").replace(/e$/, "") : word));
const gists = new Map([...entries.values()].map(({ one }) => [one, { ask: gist(one.ask), all: gist(`${one.ask} ${one.text}`), text: gist(one.text) }]));
const common = new Map<string, number>();
gists.forEach(({ all }) => all.forEach(word => common.set(word, (common.get(word) ?? 0) + 1)));
/** A word few answers share says more about the subject than one they all do. */
const weight = (word: string) => Math.log(1 + gists.size / (common.get(word) ?? gists.size));
const total = (words: Set<string>) => [...words].reduce((sum, word) => sum + (common.has(word) ? weight(word) : 0), 0);
/** From 0 to 1, how much of the same thing two texts say. A long answer doesn't win just by having more words. */
const alike = (said: Set<string>, words: Set<string>) => {
  const both = [...words].filter(word => said.has(word)), size = Math.sqrt(total(said) * total(words));
  // One word in common can be chance.
  return both.length < 2 || !size ? 0 : total(new Set(both)) / size;
};
/** Below these, what two texts share is chance. A link under the answer already says which project it is. */
const ALIKE = .25, LINKED = .1;

/** A line of the conversation, as far as choosing the next question goes. */
export interface Said { from: "visitor" | "site"; text?: string; card?: LinkPreview; view?: LiveName }
/** What names a project on its own, for an answer that only mentions it in passing. */
const NAMES: Record<string, RegExp> = {
  "congressional-office-setup-100-day-report": /\b(?:congress\w*|capitol|child labor)\b/i,
  "artificial-intelligence-in-state-government-index": /\b(?:benchmark of|state ai|ai index|state governments?)\b/i,
  "fulbright-focus-group-sponsored-by-openai": /\b(?:taiwan|fulbright)\b/i,
  "senior-thesis-local-journalism": /\b(?:thesis|australian?|local news)\b/i,
  "openai-product-testing-and-feedback": /\b(?:chatgpt lab|study mode|pulse|atlas|devday)\b/i,
  "boehringer-cares-foundation-rebrand-strategy-shift": /\b(?:boehringer|rebrand)\b/i,
};
/** A question about the whole of a project, like "what's his best project and why". */
const BROAD = /\b(?:best|favou?rite|proudest|biggest|greatest|coolest|top|main|most \w+)\b.*\b(?:projects?|work|accomplishments?|achievements?|things?)\b/i;
const OUTLETS = /new york times|reuters|msnbc|bloomberg|slate|washington post|axios|cnn|nbc|dispatch|mlive|fox 17/gi;
const PRESS = ["Who covered Isaac’s child labor story?", "What national press did Isaac secure?"];

/** A question and everything said back to it. */
type Turn = Said[];
const turnsOf = (thread: Said[]) => thread.reduce<Turn[]>((turns, line) => {
  if (line.from === "visitor" || !turns.length) turns.push([line]); else turns.at(-1)!.push(line);
  return turns;
}, []);
/**
 * What a turn was about: the written question it asked or answered, and the project. Someone who types, and an AI that answers in its own words,
 * rarely use the words of a written question, so the project comes from the link under the answer, or else from what was said, and the question is the one it says most of.
 */
function about(turn: Turn): { last?: Entry; topic?: string; told?: string[] } {
  const question = turn[0].from === "visitor" ? entry(turn[0].text ?? "") : undefined;
  const last = question ?? [...entries.values()].find(({ one }) => turn.some(({ from, text, view }) => from === "site" && (text && plain(text) === plain(one.text) || view && view === one.view)));
  const linkedTo = turn.map(({ card }) => projectOf(card)).filter(Boolean).pop();
  if (last) return { last, topic: last.project ?? linkedTo };
  const answer = turn.filter(({ from }) => from === "site").map(({ text }) => text ?? "").join(" ");
  // An answer that lists the outlets has told who covered it.
  const told = new Set(answer.toLowerCase().match(OUTLETS)).size > 1 ? PRESS : [];
  const words = gist(turn.map(({ text }) => text ?? "").join(" "));
  const near = [...entries.values()].filter(({ project }) => !linkedTo || project === linkedTo).map(({ one, project }) => ({ one, project, score: alike(words, gists.get(one)!.all) })).sort((a, b) => b.score - a.score)[0];
  const mentioned = ASKED_PROJECTS.filter(id => NAMES[id].test(answer));
  const sure = near.score > (linkedTo ? LINKED : ALIKE);
  const topic = linkedTo ?? (sure ? near.project ?? projectOf(near.one.card) : mentioned.length === 1 ? mentioned[0] : undefined);
  // The answer to a broad question was about the project as a whole, whatever detail it happened to pick.
  if (topic && turn[0].from === "visitor" && BROAD.test(turn[0].text ?? "")) return { last: entry(projectAsks(topic)[0].ask), topic, told };
  return sure ? { last: near, topic, told } : { topic, told };
}

/**
 * Questions to go on with, the best first, always ones that have a written answer. They follow from the last answer and go deeper into the same project,
 * and leave for another only when that one has run out. Nothing asked or already told comes back, and when nothing is left there are none.
 * `also` has the general questions of the page, for when the conversation isn't about any project.
 */
export function followUps(thread: Said[], count: number, { page, also = [] }: { page?: string; also?: Ready[] } = {}): Ready[] {
  const turns = turnsOf(thread).map(about);
  const texts = new Set(thread.flatMap(({ text }) => text ? [plain(text)] : []));
  const views = new Set(thread.flatMap(({ view }) => view ?? []));
  const heard = gist(thread.filter(({ from }) => from === "site").map(({ text }) => text ?? "").join(" "));
  const told = new Set(turns.flatMap(({ last, told: also = [] }) => [...also, ...last ? [last.one.ask, ...TOLD[last.one.ask] ?? []] : []]).map(plain));
  const talked = new Set(turns.map(({ topic }) => topic));
  const fresh = ({ one: { ask, text, view, card }, project }: Entry) => {
    if (texts.has(plain(ask)) || texts.has(plain(text)) || told.has(plain(ask)) || view && views.has(view)) return false;
    // A general question about a project has nothing new once that project has come up.
    if (!project && talked.has(projectOf(card) ?? "none")) return false;
    // In other words, it may have been said already.
    const words = [...gists.get(entry(ask)!.one)!.text];
    return Boolean(view) || words.filter(word => heard.has(word)).length < words.length * .75;
  };
  const here = page && ASKED_PROJECTS.includes(page) ? page : undefined;
  const found: Ready[] = [], taken = new Set<string>();
  const offer = (asks: string[]) => {
    for (const ask of asks) {
      const next = entry(ask);
      if (found.length >= count || !next || taken.has(plain(ask)) || !fresh(next)) continue;
      // Two that show the same picture are one too many.
      if (next.one.view && found.some(({ view }) => view === next.one.view)) continue;
      taken.add(plain(ask));
      found.push(next.project && next.project !== here ? linked(next.project, next.one.ask) : next.one);
    }
  };
  const named = (ready: Ready[]) => ready.map(({ ask }) => ask);

  const { last, topic: now } = turns.at(-1) ?? {};
  const topic = now ?? (last ? undefined : turns.map(({ topic: one }) => one).filter(Boolean).pop() ?? here);
  const seen = new Set(last && [plain(last.one.ask)]), line = last ? [last.one.ask] : [];
  for (const ask of line) {
    const next = (NEXT[entry(ask)!.one.ask] ?? []).filter(to => !topic || entry(to)?.project === topic || to === "Can I guess Isaac’s top AI states?");
    offer(next);
    // Past the first step it is about some project, and that one's turn comes below.
    if (!topic) break;
    for (const to of next) if (!seen.has(plain(to))) { seen.add(plain(to)); line.push(to); }
  }
  if (topic) offer([...named(projectAsks(topic)), ...BRIDGES[topic]]);
  offer(named(also));
  if (here && here !== topic) offer(named(projectAsks(here)));
  offer(named(LEADS));
  return found;
}
export const followUp = (thread: Said[], page?: string, also?: Ready[]): Ready | undefined => followUps(thread, 1, { page, also })[0];

/** For the tests: each question and what it leads to. */
export const MAP = { NEXT, BRIDGES, TOLD, knows: (ask: string) => entry(ask)?.one.ask === ask };
