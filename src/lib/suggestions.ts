import type { SuggestionSet } from "@/components/Suggestions";
import type { Ready } from "./aboutTalk";
import { counts, leader, medianScore, ranked, score } from "./aiIndexFindings";
import type { LinkPreview } from "./chatClient";
import { musicAlbums } from "./musicAlbums";
import { albumPhotos, albums, coverFor } from "./photoAlbums";
import { projectItems } from "./siteContent";

/**
 * The questions above the chat box, three for each part of a page, with their written answers. None of these ever goes to the AI.
 * Every fact is already on the site. The chat isn't Isaac, so it says "Isaac" and never "I".
 * A question has to fit on one line of the narrowest pane, so keep it at 31 characters or fewer.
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
      say("What is the ChatGPT Lab?", "An OpenAI program for testing ChatGPT products before launch. Isaac joined the first cohort in spring 2025, keeping product diaries, joining feedback sessions, and working on launch campaigns."),
      say("What did Isaac test?", "Study Mode, Pulse, Atlas, and Group Chats, all before launch. Isaac also worked on 100 Chats and the back-to-school campaign."),
      say("What is 100 Chats?", "A public book of 100 real examples of students using ChatGPT to learn, create, research, and get unstuck. Isaac contributed examples and helped turn them into the book."),
    ] },
    { part: from("Study Mode"), ready: [
      say("Why does Study Mode matter?", "An answer can be correct and still short-circuit the learning. Isaac had felt that as both a student and a teaching assistant."),
      say("How did Isaac use it?", "To think through graduate school and a five-year career plan. OpenAI featured that use in its student stories when Study Mode launched."),
      say("What was the main critique?", "The ending. Isaac pushed for good questions to still help you land the plane."),
    ] },
    { part: from("Pulse"), ready: [
      say("What does Pulse do?", "ChatGPT goes first. You wake up to personalized research that’s waiting for you."),
      say("What did Pulse catch?", "An unused day of PTO. It spotted the day on Isaac’s calendar and turned it into a plan, and OpenAI’s launch story featured it."),
      say("What did Isaac do in Atlas?", "Researched travel, translated pages from Mandarin, compared options, and turned what turned up into an itinerary or a map."),
    ] },
    { part: from("Group Chats"), ready: [
      say("What was off in Group Chats?", "The assistant often said too little or sounded canned. Isaac wanted people to be able to set how active it was."),
      say("What makes good feedback?", "For Isaac, it’s connecting what a team built to the messy way people learn, plan, and make decisions. Finding bugs is the smaller part."),
      say("What did Isaac keep asking?", "Does this make someone more capable? Can they see where the answer came from? Do they know what to do next? Does the launch story match the real experience?"),
    ] },
  ],
  [CONGRESS]: [
    { ready: [
      say("How did Isaac get there?", "Isaac started as a campaign intern, took over digital strategy during the 2022 race, then moved to Washington as the office’s first staff member. A year after starting, Isaac was running communications."),
      say("What was there on day one?", "No staff, no communications system, and no set way of working. In less than two months there were staffed offices in Washington and West Michigan."),
      say("Who was on the press list?", "TV producers in Grand Rapids, statewide political reporters, Washington correspondents, trade publications, and Spanish-language media. Isaac built it from nothing."),
    ] },
    { part: from("The child labor story"), ready: [
      say("What was the big story?", "Reports that children were working in dangerous conditions at facilities in West Michigan. Isaac developed the office’s message and planned its press strategy."),
      say("Who covered it?", "The New York Times, Reuters, Bloomberg Law, Slate, MSNBC, and The Dispatch, plus MLive, FOX 17, WWMT, and Michigan Advance at home."),
      say("Did anything change?", "The coverage ran alongside a bipartisan bill to raise penalties for child labor violations, and continued as the federal government activated an interagency task force."),
    ] },
    { part: from("State of the Union"), ready: [
      say("What’s the 100 Day Report?", "A record of the office’s first 100 days. Isaac collected and checked the information, wrote and designed it, and coordinated its release."),
      say("What did the office get done?", "In its first 100 days, more than $4 million returned to constituents, 550 cases opened, 300+ meetings and site visits, and 51 bills cosponsored. Those numbers belong to the full team."),
      say("Did it work across the aisle?", "Yes. For the 2023 State of the Union, Isaac organized a collaboration with a fellow Michigan freshman from the other party. It got more than 100,000 views."),
    ] },
  ],
  [STATES]: [
    { ready: [
      say("Are states ready for AI?", `Mostly not yet. The median score was ${Math.round(medianScore)} out of 100, and ${counts[0].count} of ${ranked.length} governments scored above 80.`),
      say("Which state came first?", `${ranked[0].state}, with ${score(ranked[0].compositeScore)} out of 100. ${ranked[1].state} and ${ranked[2].state} came next.`),
      say("Who published it?", "It was published with the Council of State Governments. Isaac built the benchmark, and recommendations for state leaders go with it."),
    ] },
    { part: from("How scores spread"), ready: [
      say("What’s missing most?", "Training, action plans, and enterprise pilots. Governments are writing rules faster than they are preparing people to use the tools."),
      say("Does more money help?", `Not by itself. ${leader.state} scored ${score(leader.compositeScore)} on a budget under $15 billion, while some of the largest budgets scored below 50.`),
      say("How many scored below 50?", `${ranked.filter(state => state.compositeScore < 50).length} of ${ranked.length} governments.`),
    ] },
    { part: from("Recommendations"), ready: [
      say("What should states do first?", "Publish clear guidance. Employees need to know what is allowed before they can experiment safely."),
      say("How was it scored?", "On 15 criteria covering adoption, infrastructure, and employee policy, then adjusted for each government’s resources. Only public evidence counts."),
      say("How current is it?", "The data is from August 2025. It’s a snapshot, not a live ranking."),
    ] },
  ],
  [TAIWAN]: [
    { ready: [
      say("How did it start?", "Many people around Isaac in Taiwan were skeptical of AI or unsure how to use it well. Isaac was already in OpenAI’s ChatGPT Lab, so pitched the team on a local program."),
      say("What happened in the Lab?", "Isaac led six sessions for educators, covering AI through work they already had to do: preparing lessons, giving feedback, and supporting language learning."),
      say("What surprised Isaac?", "The educators’ questions changed the later sessions. They spent less time on ChatGPT in the abstract and more on when and how to choose it."),
    ] },
    { part: from("Nine use cases"), ready: [
      say("What came out of it?", "Nine practical use cases that work across different kinds of teaching. OpenAI’s ChatGPT for Education newsletter published them."),
      say("What was the conference?", "An international education conference in Taiwan with more than 250 attendees. Isaac built a workshop for it on how language models work."),
      say("Whose examples were they?", "They came from people in the Lab. The workshop focused on the questions that had come up most often."),
    ] },
    { part: from("What I learned"), ready: [
      say("What did Isaac learn?", "People learn best from one another. Run as lectures, the workshops’ value would have ended when they did."),
      say("Did the skeptics come around?", "By the end, the whole group, from early adopters to skeptics, had found ways to use AI in their own work."),
      say("What makes AI adoption last?", "Starting with the people using it. Isaac came away more convinced of that."),
    ] },
  ],
  [THESIS]: [
    { ready: [
      say("Why study Australia?", "It leads on laws meant to fix the decline of local news and, like the United States, has large rural areas that are hit hardest."),
      say("Who did Isaac interview?", "Sixteen current and former journalists and one expert on journalism. Everyone has an alias, so they could speak openly."),
      say("Were the hunches right?", "Not quite. Isaac started with three broad ones, and the interviews at least partly disproved all of them."),
    ] },
    { part: from("The job"), ready: [
      say("What’s it like on the job?", "Hard and insecure. Every newsroom faces a talent shortage, regional ones most of all."),
      say("Can local news make money?", "Isaac found no clear, consistently profitable answer. Print still serves older regional readers, and newsletters reach people directly."),
      say("Do subscriptions work?", "Most people interviewed didn’t favor them. They’re hard to scale and leave some readers out."),
    ] },
    { part: from("Platforms and AI"), ready: [
      say("Will AI replace reporters?", "Few of the people interviewed expected it to change local journalism much. Their biggest worry was editorial mistakes."),
      say("Do platforms pay for news?", "Not much. One newspaper owner earned $0.01 in Meta royalties in a month."),
      say("What keeps news alive?", "People credited public broadcasting. The ABC provides a base level of local reporting in regional areas."),
    ] },
    { part: from("Regulation"), ready: [
      say("So what’s the fix?", "There was no consensus. Direct payments, advertising subsidies, and platform regulation are each controversial for different reasons."),
      say("Should government step in?", "Most people interviewed wanted government funding, but many did not expect it on a large scale."),
      say("Where was it written?", "At Washington University in St. Louis, for Isaac’s honors degree in sociology. It’s called Holding the Line."),
    ] },
  ],
  [BOEHRINGER]: [
    { ready: [
      say("What was Isaac’s part?", "Turning a new brand direction into finished work. The broader team set the direction, and Isaac helped put it in place."),
      say("What got made?", "More than 25 communications pieces in the new brand, along with updated web pages and clearer copy."),
      say("Who else worked on it?", "Isaac worked with the UX and brand strategy teams."),
    ] },
    { part: from("Inside the company"), ready: [
      say("What did employees see?", "A company-wide newsletter Isaac built, and a new way of writing about volunteering, in the same voice and look."),
      say("Did people read it?", "Yes. The newsletter had an 80% open rate."),
      say("Did it work?", "Annual employee volunteering rose 25% in the 2025 rollout."),
    ] },
  ],
};

const known = new Map(Object.entries(PROJECT_SETS).flatMap(([id, sets]) => sets.flatMap(({ ready }) => ready.map(one => [`${id} ${one.ask}`, one] as const))));
/** The same answer away from its project's page, with a way there. */
const linked = (id: string, ask: string, as = ask): Ready => {
  const one = known.get(`${id} ${ask}`)!;
  return { ...one, id: `${one.id}-linked`, ask: as, card: project(id) };
};

const most = albums.map(album => ({ album, count: albumPhotos(album).length })).sort((a, b) => b.count - a.count)[0];
const photos = (title: string, folder?: string): LinkPreview => {
  const album = albums.find(entry => entry.folder === folder) ?? most.album;
  return { url: folder ? `/photos?album=${folder}` : "/photos", title, site: "Photos", image: coverFor(album) };
};
const artists = [...new Set(musicAlbums.map(({ artist }) => artist))];
const repeated = artists.map(artist => ({ artist, records: musicAlbums.filter(album => album.artist === artist) })).sort((a, b) => b.records.length - a.records.length)[0];

/** On the homepage, one set for each project, then the photos and the music. */
export const HOME_SETS: SuggestionSet[] = [
  { part: `[data-topic="${OPENAI}"]`, ready: [linked(OPENAI, "What did Isaac test?"), linked(OPENAI, "What did Pulse catch?", "What did ChatGPT catch?"), linked(OPENAI, "What makes good feedback?")] },
  { part: `[data-topic="${CONGRESS}"]`, ready: [linked(CONGRESS, "How did Isaac get there?", "How did Isaac get to D.C.?"), linked(CONGRESS, "What was the big story?"), linked(CONGRESS, "What did the office get done?")] },
  { part: `[data-topic="${STATES}"]`, ready: [linked(STATES, "Are states ready for AI?"), linked(STATES, "Which state came first?", "Which state is most ready?"), linked(STATES, "What’s missing most?")] },
  { part: '[data-topic="photos"]', ready: [
    say("Where are these from?", `${albums.length} places so far, from Iceland to New Zealand. Isaac took all of them.`, photos("All photos")),
    say("Which place has the most?", `${most.album.location}, with ${most.count} photos.`, photos(most.album.location, most.album.folder)),
    say("Any photos from Taiwan?", "Plenty. Isaac spent a year there as a Fulbright Scholar.", photos("Taiwan", albums.find(({ location }) => location === "Taiwan")?.folder)),
  ] },
  { part: '[data-topic="music"]', ready: [
    say("What does Isaac listen to?", `${artists.slice(0, 4).join(", ")}, and ${artists.length - 4} more artists in this stack.`),
    say("Who shows up most?", `${repeated.artist}, with ${repeated.records.length} records: ${repeated.records.map(({ album }) => `“${album}”`).join(", ")}.`),
    say("How do I play one?", "Bring a record to the front, then press play beside its name. The one in front also links to TIDAL."),
  ] },
];

/** One set for the whole list of projects. */
export const WORK_SETS: SuggestionSet[] = [{ ready: [
  say("Where should I start?", "With the child labor story, if you like news. Isaac ran the press strategy for a new congressional office when it broke.", project(CONGRESS)),
  linked(STATES, "Are states ready for AI?"),
  linked(THESIS, "Will AI replace reporters?"),
] }];

export const ABOUT_SETS: SuggestionSet[] = [
  { ready: [
    say("What is Isaac doing now?", "Working in operations at Summation, an AI company led by a co-founder of Opendoor and backed by Benchmark and Kleiner Perkins."),
    say("What is Isaac into?", "Interface design, local AI models, and model alignment, most of all."),
    say("Where is Isaac based?", "Seattle, Washington."),
  ] },
  { part: "#experience", ready: [
    linked(OPENAI, "What is the ChatGPT Lab?"),
    linked(CONGRESS, "How did Isaac get there?", "How did Isaac get to D.C.?"),
    linked(TAIWAN, "What happened in the Lab?", "What did Isaac do in Taiwan?"),
  ] },
  { part: "#education", ready: [
    say("What did Isaac study?", "Sociology at Washington University in St. Louis, graduating summa cum laude.", project(THESIS)),
    say("Any honors?", "A Fulbright to Taiwan, a Truman Scholarship, and a place as a Rhodes Scholarship finalist."),
    { ...say("How do I reach Isaac?", "Write a note right here and it goes straight to Isaac."), offer: true },
  ] },
];

export const projectSets = (id: string): SuggestionSet[] | undefined => PROJECT_SETS[id];
