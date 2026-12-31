import { afterEach, beforeEach, expect, it, vi } from "vitest";
import handler from "../../api/writing";
import { readFeed, resetSubstackCache } from "../../server/substack";
import type { ApiRequest, ApiResponse } from "../../server/http";

const item = (n: number, extra = "") => `<item><title><![CDATA[Post ${n} & more]]></title><link>https://isaacseiler.substack.com/p/post-${n}</link><pubDate>Thu, 31 Dec 2026 12:00:00 GMT</pubDate><enclosure url="https://substackcdn.com/a.jpg?x=1&amp;y=2" length="0" type="image/jpeg"/><content:encoded><![CDATA[<p>Words ${n}</p>${extra}]]></content:encoded></item>`;
const feed = (items: string[]) => `<?xml version="1.0"?><rss xmlns:content="x"><channel><title>T</title>${items.join("")}</channel></rss>`;
const REST = '\n <p>\n <a href="https://isaacseiler.substack.com/p/post-1">\n Read more\n </a>\n </p>\n ';
const call = async (url: string) => {
  const result = { statusCode: 0, body: {} as Record<string, any>, headers: {} as Record<string, string> }; // eslint-disable-line @typescript-eslint/no-explicit-any
  const response = { setHeader: (name: string, value: string) => { result.headers[name] = value; }, end: (text: string) => { result.body = JSON.parse(text); }, set statusCode(code: number) { result.statusCode = code; } };
  await handler({ url, method: "GET", headers: {} } as unknown as ApiRequest, response as unknown as ApiResponse);
  return result;
};
const serve = (answers: (url: string) => Response) => { const fetcher = vi.fn(async (url: string) => answers(url)); vi.stubGlobal("fetch", fetcher); return fetcher; };
const twenty = Array.from({ length: 20 }, (_, index) => item(index + 1));

beforeEach(() => { resetSubstackCache(); vi.spyOn(console, "error").mockImplementation(() => {}); });
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); vi.useRealTimers(); });

it("reads a post, and marks one that Substack cuts short for subscribers", () => {
  const [open, paid] = readFeed(feed([item(2), item(1, REST)]));
  expect(open).toMatchObject({ slug: "post-2", title: "Post 2 & more", image: "https://substackcdn.com/a.jpg?x=1&y=2", more: false });
  expect(paid).toMatchObject({ more: true, html: "<p>Words 1</p>" });
});
it("takes a podcast's picture from its words, never from its sound file", () => {
  const audio = item(1, '<img src="https://x.test/p.jpg">').replace("image/jpeg", "audio/mpeg");
  expect(readFeed(feed([audio]))[0].image).toBe("https://x.test/p.jpg");
});
it("answers with no posts, cached, before the first one", async () => {
  serve(() => new Response(feed([])));
  const answer = await call("/api/writing");
  expect(answer).toMatchObject({ statusCode: 200, body: { posts: [] } });
  expect(answer.headers["Cache-Control"]).toContain("s-maxage=300");
});
it("keeps posts that have left the feed, page by page, without repeats", async () => {
  const old = (n: number) => ({ slug: `post-${n}`, title: `Post ${n}`, post_date: "2025-01-01T00:00:00Z", cover_image: null, audience: "everyone" });
  serve(url => url.endsWith("/feed") ? new Response(feed(twenty)) : url.includes("/posts/post-22") ? Response.json({ ...old(22), audience: "only_paid", body_html: "<p>Old</p>" })
    : url.includes("cursor=next") ? Response.json({ posts: [old(22)], nextCursor: null }) : Response.json({ posts: [old(20), old(21)], nextCursor: "next" }));
  expect((await call("/api/writing")).body.posts.map((post: { slug: string }) => post.slug).slice(18)).toEqual(["post-19", "post-20", "post-21", "post-22"]);
  expect((await call("/api/writing?post=post-22")).body.post).toMatchObject({ html: "<p>Old</p>", more: true });
});
it("still shows the newest posts when the archive fails", async () => {
  serve(url => url.endsWith("/feed") ? new Response(feed(twenty)) : new Response("{}", { status: 500 }));
  expect((await call("/api/writing")).body.posts).toHaveLength(20);
});
it("shows what it had when Substack goes down, and says so when it had nothing", async () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  serve(() => new Response("no", { status: 503 }));
  expect((await call("/api/writing")).statusCode).toBe(502);
  serve(() => new Response(feed([item(1)])));
  await call("/api/writing");
  vi.setSystemTime(Date.now() + 600_000);
  serve(() => new Response("no", { status: 503 }));
  expect((await call("/api/writing")).body.posts).toHaveLength(1);
});
it("never asks Substack for an address it doesn't know", async () => {
  const fetcher = serve(() => new Response(feed([item(1)])));
  expect((await call("/api/writing?post=../../user")).statusCode).toBe(404);
  expect(fetcher).not.toHaveBeenCalled();
  expect((await call("/api/writing?post=nope")).statusCode).toBe(404);
  expect(fetcher).toHaveBeenCalledTimes(1);
});
