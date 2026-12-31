import type { SuggestionSet } from "@/components/Suggestions";
import type { Ready } from "./aboutTalk";
import { counts, leader, medianScore, ranked, score } from "./aiIndexFindings";
import type { LinkPreview } from "./chatClient";
import { projectItems } from "./siteContent";

/**
 * The questions above the chat box, three for each part of a page, with their written answers. None of these ever goes to the AI.
 * The owner's rules: each question points at one piece of Isaac's work that shows a strength, is one a hiring manager might ask,
 * names Isaac, and is seven words at most. No general questions, and never the name of the member of Congress.
 * Every fact is already on the site. The chat isn't Isaac, so it says "Isaac" and never "I".
 */
const say = (ask: string, text: string, card?: LinkPreview): Ready => ({ id: ask.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/-$/, ""), ask, text, card });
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
      say("What did Isaac do at ChatGPT Lab?", "Isaac joined OpenAI’s first ChatGPT Lab cohort and tested Study Mode, Pulse, Atlas, and Group Chats before launch, through product diaries, feedback sessions, and launch campaigns."),
      say("Where did OpenAI feature Isaac’s work?", "In its Study Mode student stories, its Pulse launch story, and the ChatGPT for Education newsletter, which published Isaac’s nine practical use cases from Taiwan."),
      say("What did Isaac add to 100 Chats?", "Real examples from research, writing, and policy work. Isaac also helped turn the Lab’s 100 student examples into a public book."),
    ] },
    { part: from("Study Mode"), ready: [
      say("How did Isaac use Study Mode?", "To think through graduate school and a five-year career plan. OpenAI featured that use in its student stories at launch."),
      say("What was Isaac’s Study Mode feedback?", "That good questions still need to help you land the plane. Isaac knew the problem as a student and a teaching assistant: an answer can be correct and still short-circuit the learning."),
      say("What was Isaac’s Back to School role?", "Reviewing concepts and prompt cards for the campaign. Isaac pushed for more career examples and contributed a real prompt about finding a policy internship in Washington, D.C."),
    ] },
    { part: from("Pulse"), ready: [
      say("What was Isaac’s feedback on Pulse?", "Make its best moments easier to find and trust, with a more visible home, compact cards, clearer sources, better preference controls, and fewer canned replies."),
      say("How did Isaac test Atlas?", "On real tasks: researching travel, translating pages from Mandarin, comparing options, and turning the results into an itinerary or a map."),
      say("What did Isaac push for in Atlas?", "Browsing and chatting that feel like one product, more control over the model doing the work, and recommendations that don’t look like ads."),
    ] },
    { part: from("Group Chats"), ready: [
      say("How did Isaac test Group Chats?", "As the person running the group. The assistant often said too little or sounded canned, so Isaac asked for a way to set how active it is."),
      say("How does Isaac judge a new product?", "With four questions. Does it make someone more capable? Can they see where the answer came from? Do they know what to do next? Does the launch story match the real experience?"),
      say("What did Isaac learn about feedback?", "That finding bugs is the smaller part. The more useful part is connecting what a team built to the messy way people learn, plan, and make decisions."),
    ] },
  ],
  [CONGRESS]: [
    { ready: [
      say("How did Isaac launch a House office?", "As its first staff member. Isaac helped hire the team, negotiate leases, and set goals for the first 100 days. In less than two months, there were staffed offices in Washington and West Michigan."),
      say("How did Isaac build a press network?", "From nothing. Isaac reached out to local TV producers, statewide and Washington reporters, trade publications, and Spanish-language media, and learned what each one covered. Within a few months the network was active."),
      say("What did Isaac do on the campaign?", "Isaac started as an intern, then took over digital strategy and operations during the 2022 race, including its online presence, public content, and photography."),
    ] },
    { part: from("The child labor story"), ready: [
      say("How did Isaac handle a national story?", "When reports emerged of children working in dangerous conditions in West Michigan, Isaac developed the office’s message, planned the press strategy, pitched reporters, and prepared interviews. The New York Times, Reuters, and MSNBC covered it."),
      say("Who covered the story Isaac pitched?", "The New York Times, Reuters, Bloomberg Law, Slate, MSNBC, and The Dispatch, plus MLive, FOX 17, WWMT, and Michigan Advance in Michigan."),
      say("What other coverage did Isaac secure?", "National stories on immigration, the economy, gun violence, and faith, in The Washington Post, NBC News, Axios, CNN, The 19th, and The Dispatch."),
    ] },
    { part: from("State of the Union"), ready: [
      say("How did Isaac work across the aisle?", "For the 2023 State of the Union, Isaac organized a collaboration with the office of a fellow Michigan freshman from the other party. It got more than 100,000 views."),
      say("What did Isaac’s 100 Day Report show?", "More than $4 million returned to constituents, 550 cases opened, and 300+ meetings and site visits. Those results belong to the full team. Isaac checked the numbers, and wrote and designed the report."),
      say("How did Congress recognize Isaac?", "With an entry in the Congressional Record. It cites establishing the office, producing newsletters, and securing media appearances, among other work."),
    ] },
  ],
  [STATES]: [
    { ready: [
      say("What did Isaac’s AI benchmark find?", `Most governments aren’t ready for AI. The median score was ${Math.round(medianScore)} out of 100, and only ${counts[0].count} of ${ranked.length} scored above 80.`),
      say("How did Isaac score state AI readiness?", `On 15 criteria anyone can check, such as employee guidance, training, and public plans. Isaac scored ${ranked.length} governments, then adjusted for each one’s resources.`),
      say("Which states lead Isaac’s AI benchmark?", `${ranked[0].state} is first with ${score(ranked[0].compositeScore)} out of 100, followed by ${ranked[1].state} and ${ranked[2].state}.`),
    ] },
    { part: from("How scores spread"), ready: [
      say("What gaps did Isaac find?", "Training, action plans, and enterprise pilots. Governments are writing rules faster than they are preparing people to use the tools."),
      say("Did Isaac find that budgets matter?", `Money alone didn’t decide it. ${leader.state} scored ${score(leader.compositeScore)} on a budget under $15 billion, while some of the largest budgets scored below 50.`),
      say("Who published Isaac’s AI benchmark?", "It was published with the Council of State Governments, along with recommendations for state leaders."),
    ] },
    { part: from("Recommendations"), ready: [
      say("What did Isaac recommend to states?", "Publish clear guidance, train the workforce, run public pilots, write a roadmap, put someone in charge, and show what’s in use so people can check it."),
      say("How did Isaac keep the scores fair?", "Every score rests on public evidence, and the composite adjusts for each government’s resources."),
      say("What evidence did Isaac count?", "Only public evidence about generative AI. Internal tools, private memos, and other kinds of machine learning don’t count. The data is from August 2025."),
    ] },
  ],
  [TAIWAN]: [
    { ready: [
      say("How did Isaac teach AI in Taiwan?", "Through six sessions built on work educators already had to do: preparing lessons, giving feedback, and supporting language learning. OpenAI’s education newsletter published the nine use cases that came out of it."),
      say("How did Isaac get OpenAI on board?", "Isaac was already in the ChatGPT Lab, saw that many people nearby were skeptical of AI or unsure how to use it, and pitched a local program. It became one of the first Local Labs to run."),
      say("How did Isaac adapt the sessions?", "By following the educators’ questions. Later sessions spent less time on ChatGPT in the abstract and more on when and how to choose it."),
    ] },
    { part: from("Nine use cases"), ready: [
      say("What did Isaac publish with OpenAI?", "Nine practical use cases that work across different kinds of teaching, in OpenAI’s ChatGPT for Education newsletter. Isaac reviewed the ones from the sessions and wrote them up."),
      say("What was Isaac’s conference workshop?", "How language models work, and how educators can use them without handing over their own judgment. Isaac built it for an international education conference in Taiwan with more than 250 attendees."),
      say("Where did Isaac’s examples come from?", "From people in the Lab. Isaac built the workshop around the questions that had come up most often."),
    ] },
    { part: from("What I learned"), ready: [
      say("What did Isaac learn from teaching AI?", "That people learn best from one another. Run as lectures, the workshops’ value would have ended when they did."),
      say("How did Isaac’s program reach skeptics?", "It started with work they already had to do. The group ranged from early adopters to skeptics, and by the end they had found ways to use AI in their own work."),
      say("How does Isaac think AI adoption lasts?", "By starting with the people using it. Leading the program left Isaac more convinced of that."),
    ] },
  ],
  [THESIS]: [
    { ready: [
      say("What did Isaac’s thesis uncover?", "Every newsroom faces a talent shortage, regional ones most of all, and there’s no clear, consistently profitable business model. Isaac drew that from 17 interviews on local news in Australia."),
      say("How did Isaac research local news?", "By interviewing 16 current and former journalists and one expert, chosen to cover many places, roles, and political views. Isaac checked every transcript by hand, then coded them."),
      say("Why did Isaac study Australia?", "It leads on laws meant to fix the decline of local news and, like the United States, has large rural areas that are hit hardest."),
    ] },
    { part: from("The job"), ready: [
      say("What did journalists tell Isaac?", "That the job is hard and insecure, and that local journalists help hold their communities together without being paid for it."),
      say("How did Isaac protect sources?", "Everyone has an alias, so they could speak openly about employers, platforms, and governments. Isaac also used a secure transcription service."),
      say("What did Isaac find about revenue?", "No clear, consistently profitable answer. Print still serves older regional readers, newsletters reach people directly, and most interviewees didn’t favor subscriptions."),
    ] },
    { part: from("Platforms and AI"), ready: [
      say("What did Isaac find about AI?", "Editorial mistakes were the biggest worry among the people Isaac interviewed. Few expected AI to change local journalism much."),
      say("What did Isaac find about platforms?", "Most people had a low opinion of Google and Meta but used them anyway, for a small return. One newspaper owner told Isaac about earning $0.01 in Meta royalties in a month."),
      say("What did Isaac find about funding?", "People credited public broadcasting as the lifeline of Australian news, because the ABC provides a base level of local reporting in regional areas."),
    ] },
    { part: from("Regulation"), ready: [
      say("What did Isaac find on news policy?", "No consensus. Most people wanted government funding, but many didn’t expect it on a large scale, and most doubted that regulating platforms would be practical."),
      say("Did Isaac’s early hunches hold up?", "Not fully. Isaac started with three broad ones, and the interviews at least partly disproved all of them."),
      say("What did Isaac write at WashU?", "Holding the Line, an honors thesis in sociology on why local news is shrinking in Australia and what the United States can learn from it."),
    ] },
  ],
  [BOEHRINGER]: [
    { ready: [
      say("What was Isaac’s role in the rebrand?", "Turning a new brand direction into finished work. Isaac organized the content, then worked with the UX and brand strategy teams on clear copy, updated web pages, and consistent materials."),
      say("What did Isaac make for the rebrand?", "More than 25 communications pieces in the new brand, plus a company-wide newsletter."),
      say("How did Isaac work with designers?", "Isaac gathered and organized the content, then worked with the UX and brand strategy teams to turn it into clear copy and updated web pages."),
    ] },
    { part: from("Inside the company"), ready: [
      say("What did Isaac’s rebrand work achieve?", "The 2025 rollout saw a 25% increase in annual employee volunteering, an 80% newsletter open rate, and more than 25 communications pieces."),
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

/** On the homepage, one set for each project. The photos and the music have the projects that aren't on the page. */
export const HOME_SETS: SuggestionSet[] = [
  { part: `[data-topic="${OPENAI}"]`, ready: [lab, linked(OPENAI, "What was Isaac’s Study Mode feedback?"), linked(OPENAI, "Where did OpenAI feature Isaac’s work?")] },
  { part: `[data-topic="${CONGRESS}"]`, ready: [story, linked(CONGRESS, "How did Isaac launch a House office?"), linked(CONGRESS, "How did Isaac build a press network?")] },
  { part: `[data-topic="${STATES}"]`, ready: [benchmark, linked(STATES, "How did Isaac score state AI readiness?"), linked(STATES, "What did Isaac recommend to states?")] },
  { part: '[data-topic="photos"]', ready: [taiwan, linked(TAIWAN, "How did Isaac get OpenAI on board?"), linked(TAIWAN, "What was Isaac’s conference workshop?")] },
  { part: '[data-topic="music"]', ready: [thesis, linked(THESIS, "How did Isaac research local news?"), rebrand] },
];

/** One set for the whole list of projects. */
export const WORK_SETS: SuggestionSet[] = [{ ready: [story, benchmark, taiwan] }];

export const ABOUT_SETS: SuggestionSet[] = [
  { ready: [
    say("What does Isaac do at Summation?", "Isaac works in operations. Summation is an AI company led by a co-founder of Opendoor and backed by Benchmark and Kleiner Perkins."),
    linked(CONGRESS, "How did Isaac launch a House office?"),
    lab,
  ] },
  { part: "#experience", ready: [taiwan, linked(STATES, "How did Isaac score state AI readiness?"), rebrand] },
  { part: "#education", ready: [
    say("What honors has Isaac earned?", "A Fulbright to Taiwan and a Truman Scholarship. Isaac was also a Rhodes Scholarship finalist and graduated summa cum laude from WashU."),
    thesis,
    linked(THESIS, "How did Isaac research local news?"),
  ] },
];

export const projectSets = (id: string): SuggestionSet[] | undefined => PROJECT_SETS[id];

const plain = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+/g, "");
/** How many questions stay with one project before another gets its turn. */
const STAY = 3;
const LEADS = [benchmark, taiwan, story, lab, thesis, rebrand];

/** A line of the conversation, as far as choosing the next question goes. */
interface Said { from: "visitor" | "site"; text?: string; card?: LinkPreview }
/**
 * One question to go on with, always one of the written ones above. It stays with the project that was just talked about,
 * then moves to another one. Nothing that was asked or answered already comes back, and when nothing is left there is none.
 */
export function followUp(thread: Said[], page?: string): Ready | undefined {
  const had = new Set(thread.flatMap(({ text }) => text ? [plain(text)] : []));
  const fresh = ({ ask, text }: Ready) => !had.has(plain(ask)) && !had.has(plain(text));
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
    const all = ofProject(topic), left = all.find(fresh);
    if (left && (topic === here || all.filter(one => !fresh(one)).length < STAY)) return topic === here ? left : linked(topic, left.ask);
  }
  return LEADS.find(fresh);
}
