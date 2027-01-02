import { PROFILE_BIO } from "./siteIdentity.mjs";

const PROJECT_IMG_BASE = "/project-images";
const PROJECT_FILE_BASE = "https://pub-fa8ebd83ba8d4bf99e2e7f12e394fc2f.r2.dev";
const CHAT_LAB_ASSET_BASE = "https://pub-5f3b061447bb446f9d4529f2affeb05d.r2.dev/chat-lab";
const CAP_COMMS_ASSET_BASE = "https://pub-5f3b061447bb446f9d4529f2affeb05d.r2.dev/capcomms";
const projectImg = {
  aiClassroom: `${PROJECT_IMG_BASE}/ai-classroom.jpg`,
  aiIndex: `${PROJECT_IMG_BASE}/aiindex.jpg`,
  aiNews: `${PROJECT_IMG_BASE}/ainews.jpg`,
  biCares: `${PROJECT_IMG_BASE}/bicares.jpg`,
  boehStrategy: `${PROJECT_IMG_BASE}/boehstrategy.jpg`,
  capHill: `${PROJECT_IMG_BASE}/caphill.jpg`,
  chatLab: `${PROJECT_IMG_BASE}/chatlab.jpg`,
  firstWebsite: `${PROJECT_IMG_BASE}/firstwebsite.jpg`,
  firstWebsitePreview: `${PROJECT_IMG_BASE}/firstwebsitepreview.jpg`,
  nonprofitNews: `${PROJECT_IMG_BASE}/nonprofitnews.jpg`,
  politicalConsult: `${PROJECT_IMG_BASE}/politicalconsult.jpg`,
  reporting: `${PROJECT_IMG_BASE}/reporting.jpg`,
};

export interface NewsItem {
  id: number;
  source: string;
  title: string;
  href: string;
  logoUrl: string;
  logoAlt: string;
  imageUrl?: string;
}

export interface ProjectLink {
  label: string;
  href: string;
  wide?: boolean;
}

export interface ProjectSection {
  heading: string;
  paragraphs?: string[];
  bullets?: string[];
  links?: ProjectLink[];
  media?: ProjectMedia[];
  /** The section opens straight into its text. */
  hideHeading?: boolean;
  pullQuote?: string;
  /** Who said it. */
  quoteBy?: string;
  /** The last paragraph asks questions, and each gets its own line. */
  questions?: boolean;
  stats?: {
    value: string;
    label: string;
  }[];
  /** A table of named rows. Each opens to its text. */
  rows?: {
    columns: [string, string];
    items: { name: string; note: string; text: string }[];
  };
}

export interface ProjectMedia {
  type: "image" | "carousel" | "gallery" | "video" | "pdf" | "placeholder";
  src?: string;
  width?: number;
  height?: number;
  alt?: string;
  caption?: string;
  title?: string;
  href?: string;
  poster?: string;
  fallbackPoster?: string;
  placement?: "top" | "before-links" | "bottom";
  /** Shown at its own proportions, for screenshots that would lose their edges. */
  natural?: boolean;
  /** Which part stays in view when the picture is cropped. */
  focus?: string;
  layout?: "full" | "half-left" | "half-right" | "two-up" | "two-up-square" | "three-up";
  placeholderAspect?: "landscape" | "wide" | "portrait" | "square";
  images?: {
    src: string;
    width?: number;
    height?: number;
    alt: string;
    /** The point that stays in view when it is cropped. */
    focus?: string;
    caption?: string;
  }[];
}

export interface ProjectItem {
  id: string;
  title: string;
  /** What a visitor is most likely to ask about it. The chat has to answer this even without the AI. */
  question?: string;
  source: "RESEARCH" | "WORK" | "REPORTING" | "PROJECT" | "BLOG";
  year: string;
  summary: string;
  image: string;
  /** What the cover shows. Falls back to the title. */
  imageAlt?: string;
  lead?: string;
  sections: ProjectSection[];
}

export const personName = "Isaac Seiler";

export const bioLines = PROFILE_BIO;

const NEWS_IMG_BASE = "https://pub-0f2ac8ec0d4e41b885a39ae5fd004706.r2.dev";

export const newsItems: NewsItem[] = [
  {
    id: 1,
    source: "Fulbright Taiwan",
    title: "Leading AI Literacy Efforts in Taiwan",
    href: "/projects/fulbright-focus-group-sponsored-by-openai",
    logoUrl: "https://pub-e466b845a9ef4344b05811b344fb11e1.r2.dev/openai-text.png",
    logoAlt: "Fulbright Taiwan",
    imageUrl: projectImg.aiClassroom,
  },
  {
    id: 6,
    source: "Washington University in St. Louis",
    title: "Becoming a Rhodes Scholarship Finalist",
    href: "https://source.washu.edu/2024/11/seniors-darden-seiler-were-rhodes-scholars-finalists/",
    logoUrl: "https://pub-e466b845a9ef4344b05811b344fb11e1.r2.dev/WashU.png",
    logoAlt: "WashU",
    imageUrl: `${NEWS_IMG_BASE}/rhodes.png`,
  },
  {
    id: 2,
    source: "Forbes",
    title: "Featured in Forbes: Won Public Service Award",
    href: "https://www.forbes.com/sites/michaeltnietzel/2024/04/13/the-truman-scholars-for-2024-are-announced/",
    logoUrl: "https://pub-e466b845a9ef4344b05811b344fb11e1.r2.dev/Forbes.png",
    logoAlt: "Forbes",
    imageUrl: `${NEWS_IMG_BASE}/truman.png`,
  },
];

export const projectItems: ProjectItem[] = [
  {
    id: "artificial-intelligence-in-state-government-index",
    title: "Mapping the Rise of AI Across State Government",
    question: "How ready are states for AI?",
    source: "RESEARCH",
    year: "2025",
    summary:
      "A benchmark of how U.S. state and territory governments are responding to generative AI, built from public evidence.",
    image: projectImg.aiIndex,
    sections: [
      {
        heading: "Overview",
        paragraphs: [
          "I built this benchmark to see which state and territory governments are preparing their own operations for generative AI. It was published with the Council of State Governments.",
          "It scores all 50 states, five territories, and Washington, D.C., on things anyone can check: employee guidance, training, sandboxes, pilots, governance, and public plans. Recommendations for state leaders go with it.",
          "Most governments scored below 50 out of 100. Five scored above 80.",
        ],
      },
      {
        heading: "What I Built",
        bullets: [
          "A preparedness score with 15 criteria, each based on public evidence.",
          "A composite score that adjusts for each government’s resources.",
          "Rankings for every state and territory, with a short explanation of each.",
          "Recommendations for state leaders, based on the gaps in the data.",
        ],
      },
      {
        heading: "Sources",
        links: [
          { label: "Benchmark data", href: "/files/genai-benchmark-data.xlsx" },
          { label: "Methodology and background", href: "/files/genai-benchmark-methodology.pdf" },
          { label: "Recommendations to state leaders", href: "/files/genai-recommendations-to-state-leaders.pdf" },
          { label: "Executive summary slides", href: "https://docs.google.com/presentation/d/1jAaItGFd-F7s-wUSZRsxjfbmZnqmAT5V/edit?slide=id.p1#slide=id.p1" },
        ],
      },
    ],
  },
  {
    id: "congressional-office-setup-100-day-report",
    title: "Building a Congressional Operation from Scratch",
    question: "What did Isaac do in Congress?",
    source: "WORK",
    year: "2023",
    summary:
      "How I helped launch a congressional office and build its press network, from West Michigan to Washington.",
    image: `${CAP_COMMS_ASSET_BASE}/0ch.jpeg`,
    imageAlt: "Isaac standing with three others for a formal group photo",
    lead:
      "I joined the campaign as an intern. A year later, I was running communications for a new congressional office.",
    sections: [
      {
        heading: "From campaign to office",
        paragraphs: [
          "During the 2022 race, I took over the campaign’s digital strategy and operations, including its online presence, public content, and photography. After the election, I moved to Washington, D.C., as the office’s first staff member.",
          "We started with no staff, no communications system, and no set way of working. I helped hire the first team, negotiate leases, plan the early strategy, and set goals for the first 100 days. In less than two months, we had staffed offices in Washington and West Michigan.",
        ],
        media: [
          {
            type: "image",
            src: `${CAP_COMMS_ASSET_BASE}/1ch.jpeg`,
            alt: "Isaac at a congressional campaign event during the 2022 race.",
            caption: "At a campaign event during the 2022 race.",
            placement: "top",
          },
        ],
      },
      {
        heading: "The press list",
        paragraphs: [
          "The office had no press relationships, so I started building them right away. I reached out to TV producers in Grand Rapids, statewide political reporters, Washington correspondents, trade publications, Spanish-language media, and reporters covering immigration, labor, infrastructure, and small business.",
          "Local reporters knew the district and reached the people we represented. Statewide outlets placed our work in Michigan politics. National reporters brought it into bigger policy debates.",
          "I learned what each reporter covered, what made a useful pitch, and how quickly they needed an answer. Within a few months, we had an active network from West Michigan to Washington.",
        ],
      },
      {
        heading: "The child labor story",
        paragraphs: [
          "Then reports emerged that children were working in dangerous conditions at facilities in West Michigan.",
          "The story was bigger than one company or one region. It raised questions about migrant children, corporate accountability, and weak federal penalties. I developed the office’s message, planned the press strategy, pitched reporters, and prepared interviews, connecting what was happening at home to proposed federal action.",
          "The New York Times, Reuters, Bloomberg Law, Slate, MSNBC, and The Dispatch covered it. In Michigan, MLive, FOX 17, WWMT, and Michigan Advance kept it going.",
          "The coverage ran alongside a bipartisan bill to raise penalties for child labor violations, and continued as the federal government activated an interagency task force.",
        ],
        links: [
          { label: "Reuters: Bipartisan bill targets child labor violations", href: "https://www.reuters.com/world/us/bipartisan-bill-aims-increase-penalties-us-child-labor-violations-2023-03-29/" },
          { label: "The New York Times: Migrant child labor crackdown", href: "https://www.nytimes.com/2023/02/27/us/biden-child-labor.html" },
          { label: "Bloomberg Law: Congress addresses child labor laws", href: "https://news.bloomberglaw.com/daily-labor-report/congress-answering-agencies-calls-to-address-child-labor-laws" },
          { label: "FOX 17: Federal task force activated", href: "https://www.fox17online.com/news/local-news/grand-rapids/i-will-not-stand-by-rep-scholten-helps-activate-federal-task-force-on-young-exploited-migrant-workers" },
        ],
      },
      {
        heading: "Other coverage",
        paragraphs: [
          "I also secured national coverage on immigration, the economy, gun violence, faith, and the experience of new members of Congress. It ran in The Washington Post, NBC News, Axios, CNN, The 19th, and The Dispatch.",
          "In Michigan, I worked regularly with Michigan Radio, MLive, FOX 17, WOOD TV, WZZM, WWMT, regional business publications, and Spanish-language media. They covered town halls, district visits, infrastructure funding, workforce development, telehealth, childcare, prescription drug costs, and bipartisan immigration bills.",
        ],
        links: [
          { label: "Axios: Biden’s D.C. crime decision strains House Democrats", href: "https://www.axios.com/2023/03/04/biden-dc-crime-veto-house-democrats" },
          { label: "The Washington Post: A new generation in a divided House", href: "https://www.washingtonpost.com/politics/2023/02/13/freshman-lawmakers-bipartisan-compromise/" },
          { label: "CNN: Michigan voters and the national political picture", href: "https://www.cnn.com/2023/05/05/politics/biden-enthusiasm-michigan-voters/index.html" },
          { label: "The Dispatch: The prospects for immigration reform", href: "https://thedispatch.com/article/does-a-new-immigration-reform-bill-have-a-chance/" },
          { label: "The full press list", href: "https://app.notion.com/p/Press-Hit-List-25b96844a3ac4a8abac3d749412938cb" },
        ],
      },
      {
        heading: "State of the Union",
        paragraphs: [
          "For the 2023 State of the Union, I organized a collaboration with the office of John James, a fellow Michigan freshman from the other party. What we made got more than 100,000 views across platforms.",
        ],
        media: [
          {
            type: "image",
            src: `${CAP_COMMS_ASSET_BASE}/3ch.jpeg`,
            alt: "Isaac documenting the press scrum at the 2023 State of the Union.",
            caption: "The press scrum at the 2023 State of the Union.",
            natural: true,
            placement: "before-links",
          },
        ],
      },
      {
        heading: "The 100 Day Report",
        paragraphs: [
          "I led the office’s 100 Day Report. I collected and checked information from across the office, chose what to highlight, wrote and designed it, and coordinated its release to reporters and stakeholders.",
          "The numbers belong to the full team. My job was to make sure they were accurate and easy to understand.",
        ],
        stats: [
          { value: "$4M+", label: "returned to constituents" },
          { value: "550", label: "constituent cases opened" },
          { value: "9,569", label: "constituent responses" },
          { value: "300+", label: "meetings and site visits" },
          { value: "51", label: "bills cosponsored" },
        ],
        links: [
          { label: "Read the 100 Day Report", href: "https://drive.google.com/file/d/1gdSr7RjjmidqJkLTWkyIbesVPIkECizn/view" },
        ],
      },
      {
        heading: "Recognition",
        paragraphs: [
          "My work was later recognized in the Congressional Record. The entry cites establishing the office, producing newsletters, securing media appearances, answering difficult questions, and helping people understand what the office was doing.",
        ],
        links: [
          { label: "Read the Congressional Record entry", href: "https://www.congress.gov/118/crec/2023/05/30/169/92/CREC-2023-05-30-pt1-PgE504-3.pdf" },
        ],
        media: [
          {
            type: "image",
            src: projectImg.capHill,
            alt: "Isaac speaking with a congressional colleague outside the United States Capitol.",
            placement: "top",
          },
        ],
      },
    ],
  },
  {
    id: "senior-thesis-local-journalism",
    title: "Investigating AI’s Impact on Journalism in Australia",
    question: "What was Isaac’s thesis about?",
    source: "RESEARCH",
    year: "2025",
    summary:
      "My honors thesis: 17 interviews on why local news is shrinking in Australia, and what the United States can learn from it.",
    image: projectImg.aiNews,
    sections: [
      {
        heading: "Overview",
        paragraphs: [
          "Local news is in decline in democracies around the world. I studied Australia because it leads on laws meant to fix the problem and because, like the United States, it has large rural areas that are hit hardest.",
          "The thesis is called Holding the Line. I wrote it for my sociology honors degree at Washington University in St. Louis, advised by Dr. Caitlyn Collins and Dr. Dino Christenson.",
        ],
      },
      {
        heading: "The decline in numbers",
        paragraphs: ["I started from what other researchers had already counted. These figures are cited in the thesis."],
        stats: [
          { value: "29", label: "Australian council areas where researchers found no local news outlet, print or digital (2024)" },
          { value: "72%", label: "Australian journalists surveyed who had experienced burnout in their work (Medianet, 2023)" },
          { value: "<32,000", label: "journalists left at U.S. newspapers in 2021, down from about 75,000 in 2006 (Abernathy, 2022)" },
        ],
      },
      {
        heading: "Research questions",
        bullets: [
          "What is driving the decline of local news in Australia?",
          "How are changes in the market and technology affecting local journalists?",
          "Which Australian policies help, and could they work in the United States?",
        ],
      },
      {
        heading: "How I did it",
        paragraphs: [
          "I interviewed 16 current and former journalists and one expert on journalism. I chose them to cover as many places, roles, and political views as I could.",
          "I transcribed the interviews with Trint, a secure AI service, checked every transcript by hand, and coded them with the flexible coding method. Everyone has an alias, so they could speak openly about employers, platforms, and governments.",
          "I started with three broad hunches. The interviews at least partly disproved all of them.",
        ],
      },
      {
        heading: "Who I interviewed",
        paragraphs: ["All 17 people, under the aliases I gave them."],
        rows: {
          columns: ["Alias", "Who they are"],
          items: [
            { name: "Amelia", note: "Journalism teacher", text: "Amelia is a journalism teacher with experience as a journalist. She has worked at several academic institutions and news outlets across Australia." },
            { name: "Ava", note: "Author and former journalist", text: "Ava is an author, former journalist, and board member of several major press and press-related institutions in Australia." },
            { name: "Charlotte", note: "Expert on local journalism", text: "Charlotte is widely regarded as one of the leading experts on local journalism in Australia. She is also a former journalist." },
            { name: "Ella", note: "Multimedia public reporter", text: "Ella has decades of experience as a multimedia public reporter. She is an expert on the intersection of journalism and digital technology." },
            { name: "Ethan", note: "Digital news startup owner", text: "Ethan is the owner and operator of a digital news startup in regional Australia, with over a decade of experience as a traditional print reporter." },
            { name: "Isla", note: "Journalism academic", text: "Isla is a journalism academic and former regional reporter with decades of experience in traditional press and newspaper journalism." },
            { name: "Jack", note: "Runs a news organization by email", text: "Jack operates an issues-based news organization in regional Australia that distributes news content almost entirely via email newsletter." },
            { name: "James", note: "Newspaper group chairman", text: "James is the executive chairman of an independent newspaper group, with experience as a journalist and within academia." },
            { name: "Kate", note: "Professor of journalism", text: "Kate is a professor of journalism with interests in Indigenous media and media transition. She has years of experience as an academic and media advisor." },
            { name: "Lucas", note: "Regional journalist", text: "Lucas is a journalist at a regional publication and is associated with an organization that works to support regional media in Australia." },
            { name: "Mia", note: "Former journalist", text: "Mia is a former journalist with decades of public and private journalism experience, and is associated with the Digital News Academy." },
            { name: "Noah", note: "Advocate for local news", text: "Noah is a former local journalist who now works for an organization that advocates for local and regional news outlets on a statewide level." },
            { name: "Oliver", note: "Professor and veteran journalist", text: "Oliver is a professor of journalism and veteran journalist with decades of experience in the Australian news ecosystem." },
            { name: "Olivia", note: "Professor of journalism", text: "Olivia is a professor of journalism, and has decades of experience as a journalist in public broadcasting and as a government advisor." },
            { name: "Thomas", note: "Regional newspaper manager", text: "Thomas is a general manager for a small regional newspaper group and works with an organization that advocates for regional news on a national level." },
            { name: "Todd", note: "Young journalist", text: "Todd is a young journalist who has spent time freelancing for news organizations. He participated in a rotational placement at a regional newsroom." },
            { name: "William", note: "Newspaper owner and editor", text: "William is relatively new to the journalism scene. He purchased a news outlet in his local community, and serves as its editor-in-chief." },
          ],
        },
      },
      {
        heading: "What I found",
        paragraphs: ["The thesis sums up the interviews in five findings."],
        rows: {
          columns: ["Finding", "Summary"],
          items: [
            { name: "The job", note: "Insecure work, and not enough people", text: "Across the industry and for decades, being a journalist has been defined by insecure employment. Despite this, there is a talent shortage that all newsrooms face, particularly those in regional contexts. Rural newsrooms also hesitate to hire urban college graduates because of political differences. Finally, I found that journalists carry the burden of social cohesion, a difficult job without compensation." },
            { name: "The business model", note: "No clear, profitable answer", text: "All respondents signaled issues with the traditional newsroom business model. Different journalists and newsrooms debate whether or not print or digital models are the best way forward, and it is not clear that there is a consistent, profitable solution. Most respondents did not favor subscription-based models for print or digital, citing issues of scale and accessibility." },
            { name: "Platforms and AI", note: "Limited payoff, little awareness of AI", text: "Journalists see social media as a good tool with limited payoff, especially those in regional areas. Most respondents relay negative opinions on Google and Meta. Most of all, journalists are generally unaware of the capabilities of AI technologies and tools. The biggest reported concerns regard editorial failures, while there is very limited awareness of AGI, agentic AI, or resulting potential industry upheaval." },
            { name: "Public funding", note: "Public broadcasting is the lifeline", text: "Respondents credit public broadcasting as the lifeline of the Australian news ecosystem, but see recent interventions like advertising subsidies and the News Media Bargaining Code as different degrees of ineffective or not sustainable. Private programmatic solutions present no full-scale solutions to the problems at hand." },
            { name: "Regulation", note: "No consensus", text: "Generally, respondents dislike Google and Meta but are skeptical if regulation is plausible or practical. Respondents also generally want government subsidy, but many are not hopeful that large-scale subsidy is possible or are generally wary of long-term subsidy." },
          ],
        },
      },
      {
        heading: "The job",
        pullQuote: "It’s the social glue stuff.",
        quoteBy: "Oliver, on what local papers do for a town",
        paragraphs: [
          "Journalism has been insecure work for decades. Even so, every newsroom faces a talent shortage, regional ones most of all. Rural newsrooms also hesitate to hire graduates from the cities because of political differences.",
          "Local journalists also help hold their communities together. It is a hard job, and nobody pays them for it.",
        ],
      },
      {
        heading: "The business model",
        pullQuote: "Those days are over, and they may never come back again.",
        quoteBy: "Amelia, on the “rivers of gold” newspapers once earned from advertising",
        paragraphs: [
          "Everyone I interviewed saw problems with the traditional business model. They disagreed on whether print or digital is the way forward, and I found no clear, consistently profitable answer.",
          "Print still serves older regional readers, and newsletters reach people directly. Most did not favor subscriptions, which are hard to scale and leave some readers out.",
        ],
      },
      {
        heading: "Platforms and AI",
        pullQuote: "AI won’t be able to go to a press conference and ask a prime minister or a politician questions and hold them to account.",
        quoteBy: "Lucas",
        paragraphs: [
          "Most people had a low opinion of Google and Meta but used them anyway, because that is where readers are. The return is small, especially in regional areas. One newspaper owner earned $0.01 in Meta royalties in a month.",
          "On AI, the biggest worry was editorial mistakes. Few expected it to change local journalism much, and none of the working journalists brought up artificial general intelligence.",
        ],
        media: [
          {
            type: "image",
            src: `${PROJECT_IMG_BASE}/meta-statement.png`,
            width: 738,
            height: 540,
            alt: "A Meta payment statement for July 2024 with names blacked out. The total is 0.01 U.S. dollars.",
            caption: "What Meta paid William’s newspaper for July 2024: one cent.",
            natural: true,
          },
        ],
      },
      {
        heading: "Public funding",
        pullQuote: "It does set the floor in regional Australia.",
        quoteBy: "Ava, on the ABC, Australia’s public broadcaster",
        paragraphs: [
          "People credited public broadcasting as the lifeline of Australian news. The ABC provides a base level of local reporting in regional areas.",
          "Other programs got weaker reviews. Ava called the News Media Bargaining Code, which gets platforms to pay for news, “a bit of a sugar hit rather than the path to sustainability.” Advertising subsidies raised questions about independence, who qualifies, and how long the money lasts.",
        ],
      },
      {
        heading: "Regulation",
        paragraphs: [
          "There was no consensus on any policy, existing or proposed. Most people disliked Google and Meta but doubted that regulating them would be practical. Most wanted government funding, but many did not expect it on a large scale.",
          "Direct payments, advertising subsidies, and platform regulation are each controversial for different reasons, which makes the way forward unclear.",
        ],
      },
      {
        heading: "Full thesis",
        links: [
          { label: "Read Holding the Line", href: "/files/holding-the-line.pdf" },
        ],
      },
    ],
  },

  {
    id: "communications-consultancy-supporting-local-candidates",
    title: "Communications Consultancy and Supporting Local Candidates",
    source: "WORK",
    year: "2024",
    summary:
      "An independent consultancy effort supporting local candidates through campaign websites, digital strategy, and rapid-response communications.",
    image: projectImg.politicalConsult,
    sections: [
      {
        heading: "Overview",
        paragraphs: [
          "In 2024, I decided I wanted to build my own consultancy, supporting local and federal candidates that I believed in by delivering digital and communications assets.",
          "One of the campaigns I supported was Allyson Damikolas for Tustin Unified School Board in California. I led the campaign’s digital and communications strategy, with the website functioning as the central hub for messaging, organizing, and voter-facing information.",
          "In addition to building the site, I managed social media messaging and supported rapid-response and crisis communications during high-pressure moments in the race.",
        ],
      },
      {
        heading: "Scope of Work",
        bullets: [
          "Website strategy, design, and execution.",
          "Social media messaging and content design.",
          "Rapid-response and crisis communications support.",
          "Strategic advising on campaign narrative and positioning.",
        ],
      },
      {
        heading: "Final Products",
        links: [
          { label: "Allyson’s Campaign Website", href: "https://www.allysonfortustin.com/" },
        ],
      },
    ],
  },
  {
    id: "fulbright-focus-group-sponsored-by-openai",
    title: "Leading AI Literacy Efforts in Taiwan",
    question: "How did Isaac teach AI in Taiwan?",
    source: "PROJECT",
    year: "2026",
    summary:
      "I pitched a local AI program for educators in Taiwan, led its six sessions, and shared what we learned with OpenAI’s education newsletter and an international conference.",
    image: projectImg.chatLab,
    lead:
      "During my Fulbright year in Taiwan, I kept noticing a gap between the general conversation about AI in education and the questions educators were asking.",
    sections: [
      {
        heading: "The idea",
        paragraphs: [
          "Many people in my community were skeptical of AI or unsure how to use it well.",
          "I was already part of OpenAI’s ChatGPT Lab, so I pitched the team on a local program for educators in Taiwan. With support from OpenAI and ChatGPT for Education, it became one of the first Local Labs to run.",
        ],
      },
      {
        heading: "Six sessions",
        paragraphs: [
          "I wanted educators to learn from one another, and then to share what we learned so others could use it.",
          "The six sessions covered AI fundamentals through work they already had to do: preparing lessons, giving feedback, supporting language learning, and deciding when an AI tool would create more problems than it solved.",
          "Their questions changed the later sessions. We spent less time on ChatGPT in the abstract and more on when and how educators should choose to use it. I was learning too: how they understood the tool, what they wanted from it, and where they drew the line.",
        ],
      },
      {
        heading: "Nine use cases",
        paragraphs: [
          "I reviewed the use cases from the sessions and wrote up nine practical ones that work across different kinds of teaching. OpenAI’s ChatGPT for Education newsletter published the piece.",
        ],
        links: [
          { label: "Read the recap published with OpenAI", href: "https://edunewsletter.openai.com/p/top-chats-from-the-fulbright-taiwan" },
        ],
      },
      {
        heading: "The conference",
        paragraphs: [
          "After the program, I built a workshop on LLM fundamentals and alignment for an international education conference in Taiwan with more than 250 attendees.",
          "I focused on the questions that had come up most often: how language models work, and how educators can use them without handing over their own judgment. The examples came from people in the Lab.",
        ],
        media: [
          {
            type: "image",
            placement: "top",
            src: projectImg.aiClassroom,
            alt: "Isaac Seiler presenting an AI workshop at an international education conference in Taiwan",
          },
        ],
      },
      {
        heading: "What I learned",
        paragraphs: [
          "People learn best from one another. If I had run the workshops as lectures, the value would have ended when they did.",
          "I also came away more convinced that AI adoption lasts when it starts with the people using it. The group ranged from early adopters to skeptics, and by the end they had found ways to use AI in their own work.",
        ],
      },
      {
        heading: "Program materials",
        links: [
          { label: "Program workspace", href: "https://notion.so/ChatGPT-Lab-x-Fulbright-Taiwan-261aaef174d680579138e8c1c658ab41" },
          { label: "Program introduction", href: "/files/chatgpt-lab-introduction.pdf" },
          { label: "Conference workshop", href: `${PROJECT_FILE_BASE}/Artificial%20Intelligence%20in%20the%20Classroom.pdf` },
        ],
      },
    ],
  },


  {
    id: "boehringer-cares-foundation-rebrand-strategy-shift",
    title: "Bringing the Boehringer Cares Rebrand to Life",
    question: "What did Isaac do for Boehringer Cares?",
    source: "WORK",
    year: "2025",
    summary:
      "I helped carry a new brand across the foundation’s website, employee communications, and volunteering programs.",
    image: projectImg.biCares,
    lead:
      "The Boehringer Cares Foundation had a new brand direction. My job was to help turn it into finished work that employees and the public could see and use.",
    sections: [
      {
        heading: "The rollout",
        paragraphs: [
          "The broader team set the direction, and I helped put it in place. I gathered and organized the content, then worked with the UX and brand strategy teams on clear copy, updated web pages, and a consistent set of materials.",
          "I created more than 25 communications pieces in the new brand.",
        ],
      },
      {
        heading: "Inside the company",
        paragraphs: [
          "I also built a company-wide newsletter and updated how we wrote about volunteering, so employees saw the same voice and look after the launch.",
        ],
      },
      {
        heading: "Results",
        paragraphs: ["These are from the 2025 rollout."],
        stats: [
          { value: "25%", label: "increase in annual employee volunteering" },
          { value: "80%", label: "newsletter open rate" },
          { value: "25+", label: "communications pieces" },
        ],
        links: [
          { label: "Visit the Boehringer Cares website", href: "https://www.boehringer-ingelheim.com/us/boehringer-ingelheim-cares-foundation" },
        ],
      },
    ],
  },
  {
    id: "2022-institute-for-nonprofit-news-index-survey",
    title: "The 2022 Institute for Nonprofit News Index Survey",
    source: "RESEARCH",
    year: "2022",
    summary:
      "A large-scale nonprofit news research project involving data collection, survey synthesis, and direct stakeholder outreach.",
    image: projectImg.nonprofitNews,
    sections: [
      {
        heading: "Overview",
        paragraphs: [
          "As a research assistant on the INN Index, I contributed to both the qualitative and quantitative components of a large-scale research project measuring nonprofit news organizations.",
          "I collected and cleaned data, synthesized survey responses, and conducted individual outreach to a significant subset of respondents.",
        ],
      },
      {
        heading: "Key Contributions",
        bullets: [
          "Data collection and database management.",
          "Direct stakeholder engagement.",
        ],
      },
      {
        heading: "Final Products",
        links: [
          { label: "2022 INN Index Report", href: "https://inn.org/research/inn-index/inn-index-2022/" },
        ],
      },
    ],
  },
  {
    id: "openai-product-testing-and-feedback",
    title: "Helping Shape OpenAI’s Products Before Launch",
    question: "What did Isaac test for OpenAI?",
    source: "PROJECT",
    year: "2025 cohort",
    summary:
      "What I tested, what I pushed on, and what launched as part of OpenAI’s first ChatGPT Lab.",
    image: `${CHAT_LAB_ASSET_BASE}/backtoschool.avif`,
    imageAlt: "OpenAI’s ChatGPT finals campaign on a street wall, with hand-drawn doodles around two student prompts",
    sections: [
      {
        heading: "Introduction",
        hideHeading: true,
        paragraphs: [
          "In spring 2025, I joined the first cohort of OpenAI’s ChatGPT Lab. I came in as a student, a researcher, and a very heavy ChatGPT user. My job was to notice what felt useful, what broke down, and what would make a new product make sense to people like me.",
          "I kept product diaries, joined feedback sessions, and worked on launch campaigns. I also brought a student’s view to OpenAI leaders as they decided how to launch products and talk about them.",
        ],
        links: [
          { label: "Read my one-year ChatGPT Lab reflection", href: "https://www.linkedin.com/posts/isaacseiler_its-been-a-year-since-i-interviewed-for-activity-7432119878079340544-qPPf" },
        ],
      },
      {
        heading: "100 Chats",
        paragraphs: [
          "The first big project asked what college students are using ChatGPT for. Together, the Lab collected 100 real examples of students learning, creating, researching, and getting unstuck.",
          "Mine came from places I was already using it: research, writing, policy, and the small technical problems that can derail a day. I helped turn the examples into a public book.",
        ],
        links: [
          { label: "Explore the 100 Chats Project", href: "https://chatgpt.com/100chats-project" },
        ],
        media: [
          {
            type: "gallery",
            layout: "two-up-square",
            placement: "top",
            images: [
              { src: `${CHAT_LAB_ASSET_BASE}/chatgpt-100-chats-cover.png`, width: 2000, height: 1125, alt: "Cover of the 100 Chats book" },
              { src: `${CHAT_LAB_ASSET_BASE}/chatgpt-100-chats-chat-4.png`, width: 2000, height: 1125, alt: "The 100 Chats book open to one of its chats", focus: "47% 50%" },
            ],
          },
        ],
      },
      {
        heading: "Study Mode",
        paragraphs: [
          "I had felt the problem behind Study Mode as both a student and a teaching assistant: an answer can be correct and still short-circuit the learning.",
          "I used the early version to think through graduate school and a five-year career plan. I liked that it made me supply the substance. My biggest push was about the ending: good questions still need to help you land the plane.",
          "When Study Mode launched, OpenAI featured my use case in its student stories.",
        ],
        links: [
          { label: "Explore Study Mode", href: "https://openai.com/index/chatgpt-study-mode/" },
          { label: "Watch the ChatGPT Instagram feature", href: "https://www.instagram.com/chatgpt/reel/DNyG5VvXEZM/" },
        ],
        media: [
          {
            type: "image",
            src: `${CHAT_LAB_ASSET_BASE}/OpenAI_StudyMode_Flow_7-29-2508576550.png`,
            width: 1920,
            height: 1080,
            alt: "OpenAI Study Mode product flow",
            layout: "full",
            placement: "top",
          },
        ],
      },
      {
        heading: "Back to School",
        paragraphs: [
          "I reviewed concepts and prompt cards for the back-to-school campaign and pushed for more career and professional examples. I also contributed a real prompt about finding a policy internship in Washington, D.C.",
          "For the campus events, my feedback was about getting students to take part, so they felt less like a promotion.",
        ],
        links: [
          { label: "Explore OpenAI for Education", href: "https://openai.com/education/" },
        ],
      },
      {
        heading: "Pulse",
        paragraphs: [
          "With Pulse, ChatGPT goes first: I woke up to personalized research waiting for me. Over several days, I tested it on news, career planning, creative work, travel, and my move to Taiwan.",
          "When it got personal, it felt like magic. I asked for those moments to be easier to find and trust, with a more visible home for Pulse, compact cards, clearer sources, better preference controls, and fewer canned replies.",
          "OpenAI’s launch story featured my experience.",
        ],
        links: [
          { label: "Meet ChatGPT Pulse", href: "https://openai.com/index/introducing-chatgpt-pulse/" },
        ],
        media: [
          {
            type: "gallery",
            layout: "two-up-square",
            placement: "top",
            images: [
              { src: `${CHAT_LAB_ASSET_BASE}/pulse1.webp`, width: 1920, height: 1920, alt: "ChatGPT Pulse personalized update" },
              { src: `${CHAT_LAB_ASSET_BASE}/pulse3.webp`, width: 1920, height: 1920, alt: "ChatGPT Pulse mobile experience" },
            ],
          },
        ],
      },
      {
        heading: "Atlas",
        paragraphs: [
          "Atlas is OpenAI’s browser, where the assistant understands the page you are on. I used early builds to research travel, translate pages from Mandarin, compare options, and turn what I found into an itinerary or a map.",
          "I kept coming back to the seam between browsing and chatting. I wanted the two to feel less like separate products, more control over the model doing the work, and recommendations that didn’t look like ads.",
        ],
        links: [
          { label: "Meet ChatGPT Atlas", href: "https://openai.com/index/introducing-chatgpt-atlas/" },
        ],
        media: [
          {
            type: "video",
            placement: "top",
            title: "Introducing ChatGPT Atlas",
            href: "https://openai.com/index/introducing-chatgpt-atlas/?video=1129227761",
            poster: "https://i.ytimg.com/vi/8UWKxJbjriY/maxresdefault.jpg",
            width: 1280,
            height: 720,
          },
        ],
      },
      {
        heading: "Group Chats",
        paragraphs: [
          "The early idea was direct messages inside ChatGPT, and I couldn’t say why I would use them. It got more interesting when several people and the assistant shared one room.",
          "I tested it as the person running the group. The assistant often said too little or sounded canned. I wanted people to be able to set how active it was, so it could help without taking over.",
        ],
        links: [
          { label: "Explore group chats in ChatGPT", href: "https://openai.com/index/group-chats-in-chatgpt/" },
        ],
        media: [
          {
            type: "video",
            placement: "top",
            title: "Introducing group chats in ChatGPT",
            href: "https://openai.com/index/group-chats-in-chatgpt/?video=1138973380",
            poster: `${CHAT_LAB_ASSET_BASE}/Group_Chat__Blog__1920x1080__2_.webp`,
            width: 1920,
            height: 1080,
          },
        ],
      },
      {
        heading: "DevDay 2026",
        paragraphs: [
          "OpenAI’s community team invited me to DevDay in San Francisco on September 29, 2026. I was able to talk about education and AI with Sam Altman, with a group of other students and people in education who came from across the United States and the world.",
          "It was the biggest DevDay ever, with more than 20 major announcements. One was dots, always-on agents that get to know what matters to you and keep working on your behalf.",
        ],
        links: [
          { label: "Read the DevDay 2026 recap", href: "https://openai.com/index/devday-2026-recap/" },
        ],
        media: [
          { type: "image", placement: "top", focus: "50% 40%", src: "/project-images/devday-keynote.jpg", width: 1600, height: 1200, alt: "A speaker on stage at DevDay beside a large screen reading “dots”, seen over a full crowd" },
          { type: "image", placement: "bottom", focus: "50% 88%", src: "/project-images/devday-group.jpg", width: 1600, height: 1200, alt: "A large group wearing blue lanyards, smiling and waving in front of tall windows" },
        ],
      },
    ],
  },
];

export const hiddenProjectIds = new Set([
  "communications-consultancy-supporting-local-candidates",
  "2022-institute-for-nonprofit-news-index-survey",
]);

const workProjectPriority = [
  "artificial-intelligence-in-state-government-index",
  "congressional-office-setup-100-day-report",
  "fulbright-focus-group-sponsored-by-openai",
];

export const orderProjectItemsForWork = (items: ProjectItem[]) => {
  const originalOrder = new Map(items.map((project, index) => [project.id, index]));
  const rank = (project: ProjectItem) => {
    const priorityIndex = workProjectPriority.indexOf(project.id);
    return priorityIndex === -1
      ? workProjectPriority.length + (originalOrder.get(project.id) ?? items.length)
      : priorityIndex;
  };

  return [...items].sort((left, right) => rank(left) - rank(right));
};


/** The project after this one, in the order of the work page, and back to the first after the last. */
export const nextProject = (id: string) => {
  const shown = orderProjectItemsForWork(projectItems).filter(project => !hiddenProjectIds.has(project.id));
  return shown[(shown.findIndex(project => project.id === id) + 1) % shown.length];
};

export const featuredProjectIds = [
  "artificial-intelligence-in-state-government-index",
  "congressional-office-setup-100-day-report",
  "senior-thesis-local-journalism",
  "boehringer-cares-foundation-rebrand-strategy-shift",
];
