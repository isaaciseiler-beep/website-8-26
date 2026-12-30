import { albums, coverFor } from "../src/lib/photoAlbums.js";
import { musicAlbums } from "../src/lib/musicAlbums.js";
import { GITHUB_URL, LINKEDIN_URL, SUBSTACK_URL } from "../src/lib/site.js";
import { hiddenProjectIds, newsItems, projectItems } from "../src/lib/siteContent.js";
import { profilePhotoUrl } from "../src/lib/tileImages.js";

/** A card in the chat, the way Messages shows a link. Everything on it is already on the site: no address is ever fetched. */
export interface LinkPreview { url: string; title: string; site: string; image?: string }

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
  [/\bfield guide\b/, "Top chats from the Fulbright Taiwan lab", "https://edunewsletter.openai.com/p/top-chats-from-the-fulbright-taiwan"],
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

/** Asking to see something. Without it, a general answer gets no card. */
const WANTS_TO_SEE = /\b(?:show|see|look at|browse|open|view|link|links|page|portfolio|where can i)\b/;

/** Most replies have no card. There is one, the closest, when a single project, album, or article is what the reply is about, or someone asks to see something, and only for pages that exist. */
export function linkPreviews(question: string, answer: string, sources: Array<string | undefined>): LinkPreview[] {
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
