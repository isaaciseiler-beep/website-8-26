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
  "What was Isaac’s AI workshop about?": ["Where did Isaac get AI workshop examples?", "What did Isaac learn from teaching AI?"],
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
const shared = (said: Set<string>, words: Set<string>) => [...words].reduce((sum, word) => sum + (said.has(word) ? weight(word) : 0), 0);
/** Below this, what two things share is chance. */
const ALIKE = 5;

/** A line of the conversation, as far as choosing the next question goes. */
export interface Said { from: "visitor" | "site"; text?: string; card?: LinkPreview; view?: LiveName }
/**
 * One question to go on with, always one that has a written answer. It follows from the last answer and goes deeper into the same project,
 * and leaves for another only when that one has run out. Nothing asked or already told comes back, and when nothing is left there is none.
 */
export function followUp(thread: Said[], page?: string): Ready | undefined {
  const texts = new Set(thread.flatMap(({ text }) => text ? [plain(text)] : []));
  const views = new Set(thread.flatMap(({ view }) => view ?? []));
  const heard = gist(thread.filter(({ from }) => from === "site").map(({ text }) => text ?? "").join(" "));
  const told = new Set(thread.flatMap(({ from, text }) => from === "visitor" && text ? TOLD[entry(text)?.one.ask ?? ""] ?? [] : []).map(plain));
  const fresh = ({ ask, text, view }: Ready) => {
    if (texts.has(plain(ask)) || texts.has(plain(text)) || told.has(plain(ask)) || view && views.has(view)) return false;
    // In other words, it may have been said already.
    const words = [...gists.get(entry(ask)!.one)!.text];
    return Boolean(view) || words.filter(word => heard.has(word)).length < words.length * .75;
  };
  const here = page && ASKED_PROJECTS.includes(page) ? page : undefined;
  const offer = (ask: string): Ready | undefined => {
    const found = entry(ask);
    return found && fresh(found.one) ? found.project && found.project !== here ? linked(found.project, found.one.ask) : found.one : undefined;
  };
  const first = (asks: string[]) => { for (const ask of asks) { const one = offer(ask); if (one) return one; } };

  const asked = thread.map(({ from }) => from).lastIndexOf("visitor");
  const turn = thread.slice(Math.max(0, asked));
  const words = gist(turn.map(({ text }) => text ?? "").join(" "));
  const question = turn[0]?.from === "visitor" ? entry(turn[0].text ?? "") : undefined;
  // Typed in other words, a written answer is still known by what it says.
  const last = question ?? [...entries.values()].find(({ one }) => turn.some(({ from, text, view }) => from === "site" && (text && plain(text) === plain(one.text) || view && view === one.view)));
  const like = (asks: Ready[]) => asks.filter(fresh).map(one => ({ one, score: shared(words, gists.get(entry(one.ask)!.one)!.all) })).sort((a, b) => b.score - a.score)[0];
  const closest = () => {
    const best = ASKED_PROJECTS.map(id => ({ id, score: Math.max(...projectAsks(id).map(one => shared(words, gists.get(one)!.all))) })).sort((a, b) => b.score - a.score)[0];
    return best.score > ALIKE ? best.id : undefined;
  };
  const earlier = () => thread.slice(0, asked).map(({ from, text, card }) => projectOf(card) ?? (from === "visitor" && text ? entry(text)?.project : undefined)).filter(Boolean).pop();
  const topic = last?.project ?? turn.map(({ card }) => projectOf(card)).filter(Boolean).pop() ?? (last ? undefined : closest() ?? earlier() ?? here);

  if (last) {
    const seen = new Set([plain(last.one.ask)]), line = [last.one.ask];
    for (const ask of line) {
      const next = (NEXT[entry(ask)!.one.ask] ?? []).filter(to => !topic || entry(to)?.project === topic || to === "Can I guess Isaac’s top AI states?");
      const one = first(next);
      if (one) return one;
      for (const to of next) if (!seen.has(plain(to))) { seen.add(plain(to)); line.push(to); }
    }
  }
  if (topic) {
    // The AI's own words have no place in the map, so what they share with a written answer decides.
    const near = last ? undefined : like(projectAsks(topic));
    const one = near && near.score > ALIKE ? offer(near.one.ask) : first(projectAsks(topic).map(({ ask }) => ask));
    if (one) return one;
  }
  return first([...topic ? BRIDGES[topic] : [], ...here && here !== topic ? projectAsks(here).map(({ ask }) => ask) : [], ...LEADS.map(({ ask }) => ask)]);
}

/** For the tests: each question and what it leads to. */
export const MAP = { NEXT, BRIDGES, TOLD, knows: (ask: string) => entry(ask)?.one.ask === ask };
