import { SUBSTACK_FEED_HOME } from "../src/lib/site.js";

/** A post as the list needs it. */
export interface PostCard { slug: string; title: string; date: string; image?: string }
/** `more` means Substack only gives out the opening, because the rest is for subscribers. */
export interface Post extends PostCard { html: string; url: string; more: boolean }

const TIMEOUT_MS = 8000;
const FRESH_MS = 5 * 60_000;
/** The feed stops at 20 posts. Anything older comes from the publication's own archive, 12 at a time. */
const FEED_SIZE = 20;
const ARCHIVE_PAGES = 40;
export const SLUG = /^[a-z0-9][a-z0-9_-]{0,199}$/i;

type Kept = { at: number; posts: Post[]; older: PostCard[] };
let kept: Kept | null = null;
let pending: Promise<Kept> | null = null;
export const resetSubstackCache = () => { kept = null; pending = null; };

const ask = async (path: string) => {
  const response = await fetch(`${SUBSTACK_FEED_HOME}${path}`, { signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (!response.ok && response.status !== 404) throw new Error(`Substack answered ${response.status}`);
  return response;
};

const NAMED: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };
const decode = (text: string) => text.replace(/&(?:#(\d+)|#x([\da-f]+)|(\w+));/gi, (whole, ten, sixteen, name) =>
  ten ? String.fromCodePoint(Number(ten)) : sixteen ? String.fromCodePoint(parseInt(sixteen, 16)) : NAMED[name] ?? whole);
/** The text of one tag. Substack wraps most of them in CDATA, which is taken as it is. */
const tag = (item: string, name: string) => {
  const inside = new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`).exec(item)?.[1].trim() ?? "";
  return /^<!\[CDATA\[/.test(inside) ? inside.replace(/<!\[CDATA\[|\]\]>/g, "") : decode(inside);
};
const firstPicture = (html: string) => { const src = /<img[^>]*?\ssrc="(https:[^"]+)"/.exec(html)?.[1]; return src && decode(src); };
/** A subscriber post ends in the feed with a link to the rest of it. */
const REST = /\s*<p>\s*<a href="[^"]*">\s*Read more\s*<\/a>\s*<\/p>\s*$/;

export function readFeed(xml: string): Post[] {
  if (!/<rss[\s>]/.test(xml)) throw new Error("Substack's feed was not a feed");
  return [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].flatMap(([, item]) => {
    const url = tag(item, "link");
    const slug = /\/p\/([^/?#]+)/.exec(url)?.[1] ?? "";
    const date = new Date(tag(item, "pubDate"));
    if (!SLUG.test(slug) || Number.isNaN(date.getTime())) return [];
    const body = tag(item, "content:encoded");
    const enclosure = /<enclosure[^>]*>/.exec(item)?.[0] ?? "";
    // A podcast's enclosure is its sound file.
    const cover = /type="image\//.test(enclosure) ? /\surl="([^"]+)"/.exec(enclosure)?.[1] : undefined;
    return [{ slug, title: tag(item, "title"), date: date.toISOString(), image: cover ? decode(cover) : firstPicture(body), url, html: body.replace(REST, ""), more: REST.test(body) }];
  });
}

type ArchivePost = { slug: string; title: string; post_date: string; cover_image?: string | null; canonical_url?: string; audience?: string; body_html?: string | null };
const card = (post: ArchivePost): PostCard => ({ slug: post.slug, title: post.title, date: post.post_date, image: post.cover_image ?? firstPicture(post.body_html ?? "") });

async function readOlder(known: Set<string>): Promise<PostCard[]> {
  const older: PostCard[] = [];
  let cursor = "";
  for (let page = 0; page < ARCHIVE_PAGES; page++) {
    const { posts, nextCursor } = await (await ask(`/api/v1/archive?sort=new&limit=12${cursor && `&cursor=${encodeURIComponent(cursor)}`}`)).json() as { posts?: ArchivePost[]; nextCursor?: string | null };
    if (!Array.isArray(posts)) throw new Error("Substack's archive has changed");
    for (const post of posts) if (SLUG.test(post.slug) && !known.has(post.slug)) { known.add(post.slug); older.push(card(post)); }
    if (!nextCursor || !posts.length) break;
    cursor = nextCursor;
  }
  return older;
}

async function load(): Promise<Kept> {
  if (kept && Date.now() - kept.at < FRESH_MS) return kept;
  const asked = pending ??= (async (): Promise<Kept> => {
    const response = await ask("/feed");
    if (!response.ok) throw new Error("Substack has no such publication");
    const posts = readFeed(await response.text());
    // The archive isn't a published interface, so the newest posts never depend on it.
    const older = posts.length < FEED_SIZE ? [] : await readOlder(new Set(posts.map(post => post.slug))).catch(error => {
      console.error("Older Substack posts failed", error instanceof Error ? error.message : "unknown");
      return kept?.older ?? [];
    });
    kept = { at: Date.now(), posts, older };
    return kept;
  })().finally(() => { pending = null; });
  // A bad moment at Substack shows what was here before.
  return asked.catch(error => { if (kept) return kept; throw error; });
}

export async function listPosts(): Promise<PostCard[]> {
  const { posts, older } = await load();
  return [...posts.map(({ slug, title, date, image }) => ({ slug, title, date, image })), ...older];
}

export async function findPost(slug: string): Promise<Post | null> {
  const { posts, older } = await load();
  const recent = posts.find(post => post.slug === slug);
  if (recent || !older.some(post => post.slug === slug)) return recent ?? null;
  const response = await ask(`/api/v1/posts/${slug}`);
  if (!response.ok) return null;
  const post = await response.json() as ArchivePost;
  return { ...card(post), url: post.canonical_url ?? `${SUBSTACK_FEED_HOME}/p/${slug}`, html: post.body_html ?? "", more: post.audience !== "everyone" };
}
