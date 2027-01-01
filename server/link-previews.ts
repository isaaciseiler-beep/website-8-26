import { albums, coverFor } from "../src/lib/photoAlbums.js";
import { musicAlbums } from "../src/lib/musicAlbums.js";
import { GITHUB_URL, LINKEDIN_URL, SUBSTACK_URL } from "../src/lib/site.js";
import { hiddenProjectIds, newsItems, projectItems } from "../src/lib/siteContent.js";
import { profilePhotoUrl } from "../src/lib/tileImages.js";

/** A card in the chat, the way Messages shows a link. Everything on it is already on the site: no address is ever fetched. */
export interface LinkPreview { url: string; title: string; site: string; image?: string; /** The visitor asked for this page, so it always shows. */ asked?: boolean }

const HOME = "seiler.page";
const MOST = 1;
const projects = projectItems.filter(project => !hiddenProjectIds.has(project.id));
const albumCard = (album: typeof albums[number]): LinkPreview => ({ url: `/photos?album=${encodeURIComponent(album.folder)}`, title: album.location, site: `Photos · ${HOME}`, image: coverFor(album) });

const PAGES = new Map<string, LinkPreview>([
  ...projects.map((project): [string, LinkPreview] => [`/projects/${project.id}`, { url: `/projects/${project.id}`, title: project.title, site: `Work · ${HOME}`, image: project.image }]),
  ["/work", { url: "/work", title: "All projects", site: HOME, image: projects.find(project => project.id === "congressional-office-setup-100-day-report")?.image }],
  ["/photos", { url: "/photos", title: "All photos", site: HOME, image: coverFor(albums.find(album => album.folder === "NewZealand") ?? albums[0]) }],
  ["/about", { url: "/about", title: "About Isaac Seiler", site: HOME, image: profilePhotoUrl }],
]);

const ACCOUNTS: Array<[RegExp, LinkPreview]> = [
  [/\blinked ?in\b/, { url: LINKEDIN_URL, title: "Isaac on LinkedIn", site: "linkedin.com" }],
  [/\bgit ?hub\b/, { url: GITHUB_URL, title: "Isaac on GitHub", site: "github.com" }],
  [/\bsubstack\b/, { url: SUBSTACK_URL, title: "Isaac on Substack", site: "substack.com" }],
  [/\bgoodreads\b|\breading list\b|\bbooks?\b/, { url: "https://www.goodreads.com/user/show/205879141-isaac-seiler", title: "Isaac’s books on Goodreads", site: "goodreads.com" }],
];

/** "Reuters: Bipartisan bill targets…" is an article with its publisher in front. */
const published = projects.flatMap(project => project.sections.flatMap(section => section.links ?? []));
const ARTICLES = published.flatMap(({ label, href }) => {
  const [, outlet, title] = label.match(/^([A-Z][^:]{2,30}): (.+)$/) ?? [];
  return outlet ? [{ outlet: outlet.toLowerCase().replace(/^the /, ""), card: { url: href, title, site: outlet } }] : [];
});
const SHORT_NAMES: Record<string, RegExp> = { "new york times": /\bnyt\b|\bny times\b/ };

/** Pages the site links to that people ask for by name. Only an address the site really uses makes a card. */
const NAMED: Array<[RegExp, title: string, url: string]> = [
  [/\bstudy mode\b/, "Study Mode in ChatGPT", "https://openai.com/index/chatgpt-study-mode/"],
  [/\bpulse\b/, "Introducing ChatGPT Pulse", "https://openai.com/index/introducing-chatgpt-pulse/"],
  [/\batlas\b/, "Introducing ChatGPT Atlas", "https://openai.com/index/introducing-chatgpt-atlas/"],
  [/\bgroup chats?\b/, "Group chats in ChatGPT", "https://openai.com/index/group-chats-in-chatgpt/"],
  [/\b100 chats\b/, "The 100 Chats Project", "https://chatgpt.com/100chats-project"],
  [/\b(?:field guide|nine use cases)\b/, "Top chats from the Fulbright Taiwan lab", "https://edunewsletter.openai.com/p/top-chats-from-the-fulbright-taiwan"],
  [/\bholding the line\b|\b(?:read|full|whole|pdf|copy)\b.*\bthesis\b/, "Holding the Line", "https://drive.google.com/file/d/1Z6-RR1Zw7z2RieJwVHdk0yOtycRIN1ia/view?usp=sharing"],
];
/** The picture that sits beside a link on its project page, so its card shows the same one. */
const PICTURES = new Map(projects.flatMap(project => project.sections.flatMap(section => {
  const [first] = section.media ?? [];
  const picture = !first ? undefined : first.type === "gallery" ? first.images?.[0]?.src : first.type === "video" ? first.poster : first.type === "image" ? first.src : undefined;
  return picture ? (section.links ?? []).slice(0, 1).map((link): [string, string] => [link.href, picture]) : [];
})));
const host = (url: string) => new URL(url).hostname.replace(/^www\./, "");
const linked = new Set(published.map(link => link.href));
const news = (pattern: RegExp, id: number): [RegExp, LinkPreview | undefined] => {
  const item = newsItems.find(entry => entry.id === id);
  return [pattern, item && { url: item.href, title: item.title, site: item.source, image: item.imageUrl }];
};
const NEWS = [news(/\brhodes\b/, 6), news(/\btruman\b|\bforbes\b/, 2)];

const plain = (text: string) => text.toLowerCase().replace(/[’]/g, "'").normalize("NFD").replace(/[\u0300-\u036f]/g, "");
const names = (text: string, name: string) => new RegExp(`(?:^|[^a-z0-9])${plain(name).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?:$|[^a-z0-9])`).test(text);
const only = <T>(items: T[]) => items.length === 1 ? items : [];

const PHOTOS = /\b(?:photos?|photograph\w*|pictures?|pics?|camera|albums?|shots?)\b/;
/** The photo album someone means. A place on its own is not enough, since Isaac has also worked in some of them. */
export const albumAsked = (question: string) => {
  const text = plain(question);
  return PHOTOS.test(text) ? albums.find(album => album.location.split(" & ").some(place => names(text, place))) : undefined;
};
/** The article someone means when they name its publisher. */
export const articleAsked = (question: string) => {
  const text = plain(question);
  return ARTICLES.find(({ outlet }) => names(text, outlet) || SHORT_NAMES[outlet]?.test(text))?.card;
};
const recordsIn = (text: string) => musicAlbums.filter(({ album, artist }) => artist.split(", ").some(name => name.length > 3 && names(text, name)) || album.includes(" ") && names(text, album));

export const recordAsked = (question: string) => recordsIn(plain(question))[0];

/** The words people use to ask for a page. A slip of the finger still finds them. */
const VOCABULARY = "work link links page pages show take open resume projects project portfolio photos photo pictures albums music records about experience linkedin github substack goodreads thesis fulbright taiwan congressional congress openai chatgpt benchmark boehringer homepage website".split(" ");
const REAL_WORDS = new Set("works worn worm wore fork pork cork line lines like word words tale talk shoe shown slow snow stake make than photon pace paces age aged pager opens opened record music's muse links linked shows takes taken abort above".split(" "));
/** One letter wrong, missing, extra, or swapped with its neighbour. */
const nearly = (a: string, b: string) => {
  if (Math.abs(a.length - b.length) > 1 || a[0] !== b[0]) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i += 1;
  return a.slice(i + 1) === b.slice(i + 1) || a.slice(i + 1) === b.slice(i) || a.slice(i) === b.slice(i + 1)
    || a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2);
};
const spelled = (text: string) => plain(text).replace(/[a-z]{4,}|lnk/g, word => VOCABULARY.includes(word) || REAL_WORDS.has(word) ? word : VOCABULARY.find(known => nearly(word, known)) ?? word);

/** What each page is called, by the people asking for it. The closest match comes first. */
const project = (id: string) => PAGES.get(`/projects/${id}`);
const projectNames: Array<[RegExp, string]> = [
  [/\bopen ?ai\b|\bchat ?gpt\b|\bproduct testing\b/, "openai-product-testing-and-feedback"],
  [/\bcongress\w*\b|\b100[ -]day\b/, "congressional-office-setup-100-day-report"],
  [/\b(?:ai )?(?:index|benchmark)\b|\bstate governments?\b/, "artificial-intelligence-in-state-government-index"],
  [/\bfulbright\b|\btaiwan\b|\beducators?\b/, "fulbright-focus-group-sponsored-by-openai"],
  [/\bthesis\b|\blocal journalism\b/, "senior-thesis-local-journalism"],
  [/\bboehringer\b|\brebrand\b/, "boehringer-cares-foundation-rebrand-strategy-shift"],
];
const RESUME: LinkPreview = { url: "/about", title: "Isaac’s résumé", site: HOME, image: profilePhotoUrl };
const MUSIC: LinkPreview = { url: "/#music", title: "Isaac’s favorite records", site: HOME };
const FRONT: LinkPreview = { url: "/", title: "Isaac Seiler", site: HOME, image: profilePhotoUrl };
const placeIn = (text: string): { card: LinkPreview; name: string } | undefined => {
  const album = albumAsked(text);
  if (album) return { card: albumCard(album), name: `the ${album.location} album` };
  const account = ACCOUNTS.find(([pattern]) => pattern.test(text))?.[1];
  if (account) return { card: account, name: account.title };
  const named = NAMED.find(([pattern, , url]) => pattern.test(text) && linked.has(url));
  if (named) return { card: { url: named[2], title: named[1], site: host(named[2]), image: PICTURES.get(named[2]) }, name: named[1] };
  const article = articleAsked(text);
  if (article) return { card: article, name: `the ${article.site} story` };
  if (/\bplain ?text\b/.test(text)) return { card: { url: "/site.md", title: "The whole site as plain text", site: HOME }, name: "the Plain Text file" };
  if (/\bterminal\b|\bagents? page\b/.test(text)) return { card: { url: "/agents", title: "Use this site from a terminal", site: HOME }, name: "Terminal" };
  const known = projects.find(({ title }) => names(text, title))?.id ?? projectNames.find(([pattern]) => pattern.test(text))?.[1];
  const page = known && project(known);
  if (page) return { card: page, name: page.title };
  if (/\bresumes?\b|\bcv\b|\bexperience\b|\bcredentials\b|\beducation\b|\bjob history\b|\bhonors\b/.test(text)) return { card: RESUME, name: "the résumé, on the About page" };
  if (PHOTOS.test(text) && !/\bmusic\b/.test(text)) return { card: PAGES.get("/photos")!, name: "the Photos page" };
  if (/\bmusic\b|\brecords\b|\bsongs?\b|\bplaylists?\b/.test(text)) return { card: MUSIC, name: "the music, on the homepage" };
  if (/\b(?:work|projects?|portfolio|case stud\w+)\b/.test(text)) return { card: PAGES.get("/work")!, name: "the Work page" };
  if (/\babout\W*$|\babout (?:me |us |him |isaac )?(?:page|section|link|url)\b|\bbio\w*\b|\bprofile\b/.test(text)) return { card: PAGES.get("/about")!, name: "the About page" };
  if (/\bhome ?page\b|\b(?:home|main|front|landing) (?:page|screen)\b|\b(?:to|for|of) (?:the|this|your|isaac's|his|their) (?:web ?)?site\b/.test(text)) return { card: FRONT, name: "the homepage" };
  return undefined;
};

const FOR_A_LINK = /\b(?:links?|lnk|url|web address)\b/;
const PLAINLY = /\b(?:show me|let me see|(?:can|could|may) (?:i|we) (?:see|view|read|visit|open|get to)|(?:want|like|love|need) to (?:see|view|read|visit|open|go to)|(?:take|bring|send|direct|point|get|lead|walk) (?:me|us)|show us|(?:go|navigate|jump) (?:back )?to (?:the|his|their|isaac's|your)|how (?:do|can|would) i (?:get to|find|see|open)|open (?:up )?(?:the|his|their|isaac's|your)|pull up|(?:have|got) (?:you )?(?:a|an|any|the) (?:resume|cv|portfolio|page|website)|where (?:can|do|could|would|should) (?:i|we|you)|where(?:'s| is| are) (?:the|his|their|your|isaac's|all))\b|\bpage\W*$/;
const ONLY_A_NAME = /^(?:(?:the|his|their|isaac's|your|see|view|open|show|go|please) )*(?:work|projects|portfolio|photos|photography|music|resume|cv|about|home|homepage|linkedin|github|substack|goodreads)(?: page)?(?: please)?\W*$/;
/** "Link?" and "show me" on their own mean whatever was being talked about. */
const POINTS_BACK = /^(?:(?:ok(?:ay)?|yes|yeah|sure|and|so|please|can|could|do|you|i|we|have|got|give|send|share|show|see|open|view|get|what's|whats|what|is|where's|where|where is|me|us|a|an|the|its|it's|it|that|this|them|one|to|for|link|links|url|page|project|there|here|take|drop|again|then)\W*)+$/;

/**
 * The page a visitor asks for, typos and all. Anyone who asks to see, open, or get a link to something here gets it.
 * `earlier` is what was said before, newest first, for a bare "link?".
 */
export const pageAsked = (question: string, earlier: string[] = [], onScreen?: string): { card: LinkPreview; name: string } | "which" | undefined => {
  const text = spelled(question).replace(/\s+/g, " ").trim();
  const link = FOR_A_LINK.test(text);
  if (!link && !PLAINLY.test(text) && !ONLY_A_NAME.test(text)) return undefined;
  const place = placeIn(text);
  if (place) return place;
  if (!link && !/\b(?:it|that|this|there|them)\b/.test(text) || !POINTS_BACK.test(text)) return undefined;
  const viewed = onScreen && project(onScreen);
  if (viewed && /\bthis\b/.test(text)) return { card: viewed, name: viewed.title };
  for (const line of earlier) {
    const before = placeIn(plain(line));
    if (before) return before;
  }
  if (viewed) return { card: viewed, name: viewed.title };
  return link ? "which" : undefined;
};

/** Asking to see something. Without it, a general answer gets no card. */
const WANTS_TO_SEE = /\b(?:show|see|look at|browse|open|view|link|links|page|portfolio|where can i)\b/;

/** Most replies have no card. There is one, the closest, when a single project, album, or article is what the reply is about, or someone asks to see something, and only for pages that exist. */
export function linkPreviews(question: string, answer: string, sources: Array<string | undefined>, wanted = pageAsked(question)): LinkPreview[] {
  if (wanted && wanted !== "which") return [{ ...wanted.card, asked: true }];
  const asked = plain(question);
  const said = plain(answer);
  const found: Array<LinkPreview | undefined> = [];
  const add = (...cards: Array<LinkPreview | undefined>) => { found.push(...cards); };

  ACCOUNTS.forEach(([pattern, card]) => { if (pattern.test(asked)) add(card); });
  ARTICLES.forEach(({ outlet, card }) => { if ([asked, said].some(text => names(text, outlet) || SHORT_NAMES[outlet]?.test(text))) add(card); });
  if (!found.length && /\b(?:articles?|press|news stor\w+|coverage)\b/.test(asked) && sources.some(url => url?.includes("congressional-office"))) add(ARTICLES[0]?.card);
  NAMED.forEach(([pattern, title, url]) => { if (pattern.test(asked) && linked.has(url)) add({ url, title, site: host(url), image: PICTURES.get(url) }); });
  NEWS.forEach(([pattern, card]) => { if (pattern.test(asked)) add(card); });

  const album = albumAsked(question);
  if (album) add(albumCard(album));
  else if (PHOTOS.test(said)) add(...only(albums.filter(({ location }) => names(said, location))).map(albumCard));

  // Covers belong to the music services, so a record is named here and shown only in its own row.
  const records = recordsIn(asked);
  add(...(records.length ? records.slice(0, 1) : only(recordsIn(said))).map(({ album: title, artist }) => ({ url: "/#music", title, site: `${artist} · ${HOME}` })));

  const pages = [...new Set(sources.filter((url): url is string => Boolean(url)))];
  add(...only(pages.filter(url => url.startsWith("/projects/"))).map(url => PAGES.get(url)));
  pages.filter(url => !url.startsWith("/projects/")).forEach(url => {
    if (url === "/photos" ? PHOTOS.test(asked) && !found.length : WANTS_TO_SEE.test(asked)) add(PAGES.get(url));
  });
  return [...new Map(found.flatMap(card => card ? [[card.url, card] as const] : [])).values()].slice(0, MOST);
}
