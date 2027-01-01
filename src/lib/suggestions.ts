import type { SuggestionSet } from "@/components/Suggestions";
import { OPENING, READY, type Ready } from "./aboutTalk";
import { OTHER_JOBS } from "./resume";
import { ANSWER_CHOICES } from "./answerChoices";
import { counts, leader, ranked, score } from "./aiIndexFindings";
import type { LinkPreview } from "./chatClient";
import type { LiveName } from "./live";
import { SITE_CARD_ENTRY } from "./siteCard.mjs";
import { projectItems } from "./siteContent";

/**
 * The questions above the chat box, three for each part of a page, with their written answers. None of these ever goes to the AI.
 * The owner's rules: each question points at one piece of Isaac's work that shows a strength, is one a hiring manager might ask,
 * names Isaac, and is seven words at most. No general questions, and never the name of the member of Congress.
 * Every fact is already on the site. The chat isn't Isaac, so it never says "I". The question names Isaac and the answer says "he", as the owner asked.
 */
const say = (ask: string, text: string, view?: LiveName, card?: LinkPreview): Ready => ({ id: ask.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/-$/, ""), ask, text, view, card });
const project = (id: string): LinkPreview | undefined => {
  const item = projectItems.find(entry => entry.id === id);
  return item && { url: `/projects/${id}`, title: item.title, site: "Work", image: item.image };
};
const from = (heading: string) => `#${heading.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "")}`;

const OPENAI = "openai-product-testing-and-feedback";
const CONGRESS = "congressional-office-setup-100-day-report";
const STATES = "artificial-intelligence-in-state-government-index";
const TAIWAN = "fulbright-focus-group-sponsored-by-openai";
const THESIS = "senior-thesis-local-journalism";
const BOEHRINGER = "boehringer-cares-foundation-rebrand-strategy-shift";

/** Beside each project on its own page. A set starts at the section it names and lasts until the next one. */
const PROJECT_SETS: Record<string, SuggestionSet[]> = {
  [OPENAI]: [
    { ready: [
      say("What did Isaac do at ChatGPT Lab?", "He joined OpenAI’s first ChatGPT Lab cohort and tested four products before launch.", "products"),
      say("Where did OpenAI feature Isaac’s work?", "In its Study Mode student stories, its Pulse launch story, and the ChatGPT for Education newsletter, which published his nine practical use cases from Taiwan."),
      say("What did Isaac add to 100 Chats?", "Real examples from research, writing, and policy work. He also helped turn the Lab’s 100 student examples into a public book."),
    ] },
    { part: from("Study Mode"), ready: [
      say("How did Isaac use Study Mode?", "To think through graduate school and a five-year career plan. OpenAI featured that use in its student stories at launch."),
      say("What was Isaac’s Study Mode feedback?", "That good questions still need to help you land the plane. He knew the problem as a student and a teaching assistant: an answer can be correct and still short-circuit the learning."),
      say("What was Isaac’s Back to School role?", "Reviewing concepts and prompt cards for the campaign. He pushed for more career examples and contributed a real prompt about finding a policy internship in Washington, D.C."),
    ] },
    { part: from("Pulse"), ready: [
      say("What was Isaac’s feedback on Pulse?", "Make its best moments easier to find and trust, with a more visible home, compact cards, clearer sources, better preference controls, and fewer canned replies."),
      say("How did Isaac test Atlas?", "On real tasks: researching travel, translating pages from Mandarin, comparing options, and turning the results into an itinerary or a map."),
      say("What did Isaac push for in Atlas?", "Browsing and chatting that feel like one product, more control over the model doing the work, and recommendations that don’t look like ads."),
    ] },
    { part: from("Group Chats"), ready: [
      say("How did Isaac test Group Chats?", "As the person running the group. The assistant often said too little or sounded canned, so he asked for a way to set how active it is."),
      say("Did Isaac go to OpenAI’s DevDay?", "Yes. OpenAI’s community team invited him to DevDay 2026 in San Francisco on September 29. He talked about education and AI with Sam Altman, with a group of other students and people in education from across the United States and the world."),
      say("When did Isaac join ChatGPT Lab?", "In spring 2025, as part of OpenAI’s first cohort."),
    ] },
  ],
  [CONGRESS]: [
    { ready: [
      say("How did Isaac launch a House office?", "As its first staff member. He helped hire the team, negotiate leases, and set goals for the first 100 days. In less than two months, there were staffed offices in Washington and West Michigan."),
      say("How did Isaac build a press network?", "From nothing. He reached out to local TV producers, statewide and Washington reporters, trade publications, and Spanish-language media, and learned what each one covered. Within a few months the network was active."),
      say("What did Isaac do on the campaign?", "He started as an intern, then took over digital strategy and operations during the 2022 race, including its online presence, public content, and photography."),
    ] },
    { part: from("The child labor story"), ready: [
      say("How did Isaac handle a national story?", "When reports emerged of children working in dangerous conditions in West Michigan, he developed the office’s message, planned the press strategy, pitched reporters, and prepared interviews. The New York Times, Reuters, and MSNBC covered it."),
      say("Who covered the story Isaac pitched?", "National outlets and Michigan’s own newsrooms.", "story"),
      say("What other coverage did Isaac secure?", "National stories on immigration, the economy, gun violence, and faith.", "coverage"),
    ] },
    { part: from("State of the Union"), ready: [
      say("How did Isaac work across the aisle?", "For the 2023 State of the Union, he organized a collaboration with the office of a fellow Michigan freshman from the other party. It got more than 100,000 views."),
      say("What did Isaac’s 100 Day Report show?", "The team’s first 100 days. He checked the numbers, and wrote and designed the report.", "report"),
      say("How did Congress recognize Isaac?", "With an entry in the Congressional Record. It cites establishing the office, producing newsletters, and securing media appearances, among other work."),
    ] },
  ],
  [STATES]: [
    { ready: [
      say("What did Isaac’s AI benchmark find?", `Most governments aren’t ready for AI. Only ${counts[0].count} of ${ranked.length} scored above 80.`, "bars"),
      say("How did Isaac score state AI readiness?", `On 15 criteria anyone can check, such as employee guidance, training, and public plans. He scored ${ranked.length} governments, then adjusted for each one’s resources.`),
      say("Which states lead Isaac’s AI benchmark?", `${ranked[0].state} is first, then ${ranked[1].state} and ${ranked[2].state}.`, "table"),
    ] },
    { part: from("How scores spread"), ready: [
      say("What gaps did Isaac find?", "Governments are writing rules faster than they are preparing people to use the tools.", "gaps"),
      say("Did Isaac find that budgets matter?", `Money alone didn’t decide it. ${leader.state} scored ${score(leader.compositeScore)} on a budget under $15 billion, while some of the largest budgets scored below 50.`),
      say("Who published Isaac’s AI benchmark?", "It was published with the Council of State Governments, along with recommendations for state leaders."),
    ] },
    { part: from("Recommendations"), ready: [
      say("What did Isaac recommend to states?", "Publish clear guidance, train the workforce, run public pilots, write a roadmap, put someone in charge, and show what’s in use so people can check it."),
      say("How did Isaac score each state?", `He scored ${ranked.length} governments on public evidence. The stronger the shade, the readier.`, "map"),
      say("What evidence did Isaac count?", "Only public evidence about generative AI. Internal tools, private memos, and other kinds of machine learning don’t count. The data is from August 2025."),
    ] },
  ],
  [TAIWAN]: [
    { ready: [
      say("How did Isaac teach AI in Taiwan?", "Through six sessions built on work educators already had to do: preparing lessons, giving feedback, and supporting language learning. OpenAI’s education newsletter published the nine use cases that came out of it."),
      say("How did Isaac get OpenAI on board?", "He was already in the ChatGPT Lab, saw that many people nearby were skeptical of AI or unsure how to use it, and pitched a local program. It became one of the first Local Labs to run."),
      say("How did Isaac adapt the sessions?", "By following the educators’ questions. Later sessions spent less time on ChatGPT in the abstract and more on when and how to choose it."),
    ] },
    { part: from("Nine use cases"), ready: [
      say("What did Isaac publish with OpenAI?", "Nine practical use cases that work across different kinds of teaching, in OpenAI’s ChatGPT for Education newsletter. He reviewed the ones from the sessions and wrote them up."),
      say("What was Isaac’s conference workshop?", "How language models work, and how educators can use them without handing over their own judgment. He built it for an international education conference in Taiwan with more than 250 attendees."),
      say("Where did Isaac’s examples come from?", "From people in the Lab. He built the workshop around the questions that had come up most often."),
    ] },
    { part: from("What I learned"), ready: [
      say("What did Isaac learn from teaching AI?", "That people learn best from one another. Run as lectures, the workshops’ value would have ended when they did."),
      say("How did Isaac’s program reach skeptics?", "It started with work they already had to do. The group ranged from early adopters to skeptics, and by the end they had found ways to use AI in their own work."),
      say("How does Isaac think AI adoption lasts?", "By starting with the people using it. Leading the program left him more convinced of that."),
    ] },
  ],
  [THESIS]: [
    { ready: [
      say("What did Isaac’s thesis uncover?", "Every newsroom faces a talent shortage, regional ones most of all, and there’s no clear, consistently profitable business model. He drew that from 17 interviews on local news in Australia."),
      say("How did Isaac research local news?", "By interviewing 16 current and former journalists and one expert, chosen to cover many places, roles, and political views. He checked every transcript by hand, then coded them."),
      say("Why did Isaac study Australia?", "It leads on laws meant to fix the decline of local news and, like the United States, has large rural areas that are hit hardest."),
    ] },
    { part: from("The job"), ready: [
      say("What did journalists tell Isaac?", "That the job is hard, and that it holds towns together. The names are aliases.", "quotes"),
      say("How did Isaac protect sources?", "Everyone has an alias, so they could speak openly about employers, platforms, and governments. He also used a secure transcription service."),
      say("What did Isaac find about revenue?", "No clear, consistently profitable answer. Print still serves older regional readers, newsletters reach people directly, and most interviewees didn’t favor subscriptions."),
    ] },
    { part: from("Platforms and AI"), ready: [
      say("What did Isaac find about AI?", "Editorial mistakes were the biggest worry among the people he interviewed. Few expected AI to change local journalism much."),
      say("What did Isaac find about platforms?", "Most people had a low opinion of Google and Meta but used them anyway, for a small return. One newspaper owner told him about earning $0.01 in Meta royalties in a month."),
      say("What did Isaac find about funding?", "People credited public broadcasting as the lifeline of Australian news, because the ABC provides a base level of local reporting in regional areas."),
    ] },
    { part: from("Regulation"), ready: [
      say("What did Isaac find on news policy?", "No consensus. Most people wanted government funding, but many didn’t expect it on a large scale, and most doubted that regulating platforms would be practical."),
      say("Did Isaac’s early hunches hold up?", "Not fully. He started with three broad ones, and the interviews at least partly disproved all of them."),
      say("What did Isaac write at WashU?", "Holding the Line, an honors thesis in sociology on why local news is shrinking in Australia and what the United States can learn from it."),
    ] },
  ],
  [BOEHRINGER]: [
    { ready: [
      say("What was Isaac’s role in the rebrand?", "Turning a new brand direction into finished work. He organized the content, then worked with the UX and brand strategy teams on clear copy, updated web pages, and consistent materials."),
      say("What did Isaac make for the rebrand?", "More than 25 communications pieces in the new brand, plus a company-wide newsletter."),
      say("How did Isaac work with designers?", "He gathered and organized the content, then worked with the UX and brand strategy teams to turn it into clear copy and updated web pages."),
    ] },
    { part: from("Inside the company"), ready: [
      say("What did Isaac’s rebrand work achieve?", "More volunteering, and a newsletter people opened.", "rebrand"),
      say("How did Isaac reach employees?", "With a company-wide newsletter and a new way of writing about volunteering, so employees saw the same voice and look after the launch."),
      say("How well was Isaac’s newsletter read?", "It had an 80% open rate across the 2025 rollout."),
    ] },
  ],
};

const known = new Map(Object.entries(PROJECT_SETS).flatMap(([id, sets]) => sets.flatMap(({ ready }) => ready.map(one => [`${id} ${one.ask}`, one] as const))));
/** The same answer away from its project's page, with a way there. */
const linked = (id: string, ask: string): Ready => {
  const one = known.get(`${id} ${ask}`)!;
  return { ...one, id: `${one.id}-linked`, card: project(id) };
};
const lab = linked(OPENAI, "What did Isaac do at ChatGPT Lab?");
const story = linked(CONGRESS, "How did Isaac handle a national story?");
const benchmark = linked(STATES, "What did Isaac’s AI benchmark find?");
const taiwan = linked(TAIWAN, "How did Isaac teach AI in Taiwan?");
const thesis = linked(THESIS, "What did Isaac’s thesis uncover?");
const rebrand = linked(BOEHRINGER, "What did Isaac’s rebrand work achieve?");

/** What people ask about anyone, and what isn't one project. */
const start = say("Where should I start with Isaac?", "Pick one.", "start");
const career = say("What does Isaac’s career look like?", "Journalism, then Congress, then AI.", "career");
const worked = say("What has Isaac worked on?", "AI, public service, journalism, and a rebrand.", "work", { url: "/work", title: "All projects", site: "Work" });
const best = say("What is Isaac best at?", "Research, communications, and teaching. See each one at work.", "best");
const photos = say("Where has Isaac taken photos?", "Swipe through a few places.", "photos", { url: "/photos", title: "All albums", site: "Photos" });
const guess = say("Can I guess Isaac’s top states?", "Which one scored higher?", "guess", project(STATES));
const who = say("Who is Isaac?", "A generalist in AI, operations, and design, now at Summation.", "career");

/** About the site itself, in the words of its own card. */
const site: LinkPreview = { url: SITE_CARD_ENTRY.href, title: SITE_CARD_ENTRY.title, site: "Work", image: SITE_CARD_ENTRY.image };
const aboutSite = [
  say("What makes Isaac’s website different?", "It’s made for people and their AI agents. Every page also comes as plain text, and the chat can run on your own computer.", undefined, site),
  say("Can my agent read Isaac’s site?", "Yes. It connects with one line in Claude Code or Codex, and answers come straight from his pages.", undefined, site),
  say("How does Isaac’s AI check facts?", "What the small model says about him is checked against his notes before you see a word.", undefined, site),
];

/** On the homepage, one set for someone who has just arrived, then one for each project. The photos and the music have the projects that aren't on the page. */
export const HOME_SETS: SuggestionSet[] = [
  { ready: [start, career, best] },
  { part: `[data-topic="${OPENAI}"]`, ready: [lab, linked(OPENAI, "Where did OpenAI feature Isaac’s work?"), linked(OPENAI, "How did Isaac test Atlas?")] },
  { part: `[data-topic="${CONGRESS}"]`, ready: [story, linked(CONGRESS, "What did Isaac’s 100 Day Report show?"), linked(CONGRESS, "Who covered the story Isaac pitched?")] },
  { part: `[data-topic="${STATES}"]`, ready: [benchmark, linked(STATES, "How did Isaac score each state?"), guess] },
  { part: `[data-topic="${SITE_CARD_ENTRY.id}"]`, ready: aboutSite },
  { part: '[data-topic="photos"]', ready: [photos, taiwan, linked(TAIWAN, "How did Isaac get OpenAI on board?")] },
  { part: '[data-topic="music"]', ready: [linked(THESIS, "What did journalists tell Isaac?"), linked(THESIS, "How did Isaac research local news?"), rebrand] },
];

/** One set for the whole list of projects. */
export const WORK_SETS: SuggestionSet[] = [{ ready: [best, benchmark, story] }];

/** On a phone, where About is its photos and the conversation opens from the box. */
export const ABOUT_SETS: SuggestionSet[] = [{ ready: [OPENING, ...READY.slice(0, 2)] }];

export const projectSets = (id: string): SuggestionSet[] | undefined => PROJECT_SETS[id];

const plain = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+/g, "");
/** How many questions stay with one project before another gets its turn. */
const STAY = 3;
const LEADS = [benchmark, taiwan, story, lab, linked(THESIS, "What did journalists tell Isaac?"), career, photos, best, rebrand, guess, thesis];

/** A line of the conversation, as far as choosing the next question goes. */
interface Said { from: "visitor" | "site"; text?: string; card?: LinkPreview; view?: LiveName }
/**
 * One question to go on with, always one of the written ones above. It stays with the project that was just talked about,
 * then moves to another one. Nothing that was asked or answered already comes back, and when nothing is left there is none.
 */
export function followUp(thread: Said[], page?: string): Ready | undefined {
  const had = new Set(thread.flatMap(({ text }) => text ? [plain(text)] : []));
  const touched = new Set(thread.map(({ view }) => view));
  const fresh = ({ ask, text, view }: Ready) => !had.has(plain(ask)) && !had.has(plain(text)) && !(view && touched.has(view));
  const ofProject = (id: string) => PROJECT_SETS[id].flatMap(({ ready }) => ready);
  const about = ({ from: who, text, card }: Said) => {
    const linkedTo = Object.keys(PROJECT_SETS).find(id => card?.url.split(/[?#]/)[0] === `/projects/${id}`);
    return linkedTo ?? (who === "visitor" && text ? Object.keys(PROJECT_SETS).find(id => ofProject(id).some(({ ask }) => plain(ask) === plain(text))) : undefined);
  };
  const here = page && page in PROJECT_SETS ? page : undefined;
  // Only the last question and its answer say what this is about.
  const turn = thread.slice(thread.map(({ from: who }) => who).lastIndexOf("visitor"));
  const topic = turn.map(about).filter(Boolean).pop() ?? here;
  if (topic) {
    const all = ofProject(topic), left = (topic === here ? undefined : all.find(one => one.view && fresh(one))) ?? all.find(fresh);
    if (left && (topic === here || all.filter(one => !fresh(one)).length < STAY)) return topic === here ? left : linked(topic, left.ask);
  }
  return LEADS.find(fresh);
}

const everyOne = [start, career, worked, best, photos, guess, ...Object.keys(PROJECT_SETS).flatMap(id => PROJECT_SETS[id].flatMap(({ ready }) => ready.map(({ ask }) => linked(id, ask))))];
/** The written answer to exactly this question, with a way to its page. */
export const byAsk = (ask: string) => everyOne.find(one => plain(one.ask) === plain(ask))!;
/** The words of a question, from the id it is counted by. A question that has since gone still reads as words. */
export const askOf = (id: string) => [...READY, ...everyOne].find(one => one.id.replace(/-linked$/, "") === id)?.ask ?? id.replaceAll("-", " ").replace(/^./, first => first.toUpperCase());
const about = (id: string) => READY.find(one => one.id === id)!;

/** What people type for the same thing. The whole message has to be one of these, so anything more particular still gets its own answer. */
const LEAD = "(?:(?:please|can i|could i|let me|show me|tell me|see|view|browse|share|what is|what are|whats|which|do you have|more|about|some|any|the|all|of) )*(?:isaac )?";
const topic = (words: string) => new RegExp(`^${LEAD}(?:${words})$`);
const ASKED: [RegExp, Ready][] = [
  [/^(?:who is|whos|tell me about|about|what does) isaac(?: seiler| do)?$/, who],
  [/^where (?:should|do|can) i (?:start|begin)$|^what should i (?:look at|see|ask|know)(?: first)?$/, start],
  [topic("photos?|photography|pictures|pics|travels?|travel photos|photos isaac (?:took|has taken)"), photos],
  [/^where (?:has|did) isaac (?:been|gone|go|travel|traveled|travelled)$/, photos],
  [topic("career|career path|resume|cv|work history|job history|experience|work experience|background|jobs|roles"), career],
  [/^where (?:has|did) isaac (?:work|worked)(?: before)?$/, career],
  [/^(?:(?:what|which|any) )?other (?:jobs?|roles?)(?: (?:has|did|does) isaac (?:had|have|held|hold|done|do|worked|work))?$/, { id: "other-jobs", ask: "What other jobs has Isaac had?", text: OTHER_JOBS }],
  [topic("projects?|work|portfolio|case studies|best work"), worked],
  [/^what (?:has|did) isaac (?:worked on|work on|done|made|make|built|build)$/, worked],
  [topic("strengths|skills|superpowers?|specialty"), best],
  [/^what is isaac (?:good|great|best|strongest) at$|^why (?:should|would) (?:i|we|someone|anyone) hire isaac$|^why hire isaac$/, best],
  [topic("awards?|honors|scholarships"), about("honors")],
  [topic("education|degrees?|college|school|university"), about("education")],
  [/^where did isaac (?:go to (?:school|college|university)|study)$|^what did isaac (?:study|major in)$/, about("education")],
  [topic("contact|contact info|contact details|email|email address"), about("contact")],
  [/^how (?:do|can|could|would) i (?:contact|reach|email|message|get in touch with|get a hold of) isaac$/, about("contact")],
  [topic("summation|current job|job|current role"), about("summation")],
  [/^(?:where does isaac work|what does isaac do (?:now|for work|for a living|today))(?: now)?$/, about("summation")],
  [topic("state ai index|ai index|state index|benchmark|ai benchmark|state ai benchmark|state ai"), benchmark],
  [topic("congress|100 day report"), byAsk("What did Isaac’s 100 Day Report show?")],
  [topic("press|press coverage|media coverage"), byAsk("Who covered the story Isaac pitched?")],
  [/^(?:who|(?:which|what) (?:news )?(?:reporters|newspapers|papers|outlets|publications|media|news)(?: outlets)?) (?:covered|reported(?: on)?|wrote about|picked up) (?:the |isaac )?(?:child labor |national )?(?:story|stories|investigation)$/, byAsk("Who covered the story Isaac pitched?")],
  [/^(?:which|what) (?:chatgpt |openai |ai )?(?:products|features|tools) (?:did|has) isaac (?:test|tested|try|tried|work on|worked on|help test)(?: (?:for|at|with) openai)?$/, lab],
  [topic("taiwan|fulbright|time in taiwan|teaching"), taiwan],
  [topic("thesis|interviews|journalism"), byAsk("What did journalists tell Isaac?")],
  [topic("openai|chatgpt lab|openai work"), lab],
  [/^(?:(?:openai )?(?:devday|dev day)(?: 2026)?|(?:did|has|was) isaac (?:go to|gone to|attend|attended|at) (?:openai )?(?:devday|dev day)(?: 2026)?|(?:did|has) isaac (?:meet|met) sam altman)$/, byAsk("Did Isaac go to OpenAI’s DevDay?")],
];
const NAMED = ranked.map(({ state }) => [state.toLowerCase().replace(/[^a-z ]/g, ""), state] as const).concat([["washington dc", "District of Columbia"]]).sort((a, b) => b[0].length - a[0].length);
const stateIn = (words: string) => NAMED.find(([name]) => ` ${words} `.includes(` ${name} `));
const atState = (state: string): Ready => {
  const one = ranked.find(entry => entry.state === state)!;
  return { ...byAsk("How did Isaac score each state?"), text: `${state === "District of Columbia" ? "Washington, D.C." : state} scored ${Math.round(one.compositeScore)} out of 100, ${one.rank === ranked.at(-1)!.rank ? `tied for last of ${ranked.length}` : `number ${one.rank} of ${ranked.length}`}.`, pick: state };
};
/** "How did Ohio score?" opens the map at Ohio. Every other word has to be about the scores. */
const stateAsked = (words: string): Ready | undefined => {
  const [said, state] = stateIn(words) ?? [];
  if (!said) return;
  const rest = ` ${words} `.replace(` ${said} `, " ").trim();
  if (!/\b(?:scored?|rank(?:ed|ing)?|index|benchmark|ready|readiness)\b/.test(rest) || !/^(?:(?:how|what|whats|where|is|was|did|does|do|the|in|on|for|of|at|with|its|state|ai|isaac|and|scored?|rank|ranked|ranking|index|benchmark|ready|readiness) ?)+$/.test(rest)) return;
  return atState(state!);
};
/** The written answer the server recognized in a question. A state it names is where the map starts. */
export const namedAnswer = (name: string, question: string): Ready | undefined => {
  const ask = Object.hasOwn(ANSWER_CHOICES, name) ? ANSWER_CHOICES[name].ask : undefined;
  const state = name === "one_state" ? stateIn(question.toLowerCase().replace(/[^a-z ]+/g, " ").replace(/\s+/g, " ").trim())?.[1] : undefined;
  return state ? atState(state) : ask ? byAsk(ask) ?? READY.find(one => one.ask === ask) : undefined;
};
/** A typed question with a written answer, wherever it is asked. It never leaves the page, whichever AI the chat has. */
export const typedAnswer = (question: string): Ready | undefined => {
  const words = question.toLowerCase().replace(/[’']s\b/g, "s").replace(/[’'.]/g, "").replace(/é/g, "e").replace(/[^a-z0-9]+/g, " ").trim()
    .replace(/\b(?:isaacs|his|her|their|your|he|she|they|him|them)\b/g, "isaac").replace(/^(?:hey|hi|ok|okay|so|and) /, "").replace(/ please$/, "");
  const exact = byAsk(question);
  if (exact) return exact;
  // "What is journalism?" isn't about Isaac.
  if (/^what(?:s| is| are) /.test(words) && !/\bisaac\b/.test(words)) return stateAsked(words);
  return ASKED.find(([says]) => says.test(words))?.[1] ?? stateAsked(words);
};
