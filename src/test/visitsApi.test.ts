import { Readable } from "node:stream";
import { PGlite } from "@electric-sql/pglite";
import { afterEach, beforeAll, beforeEach, expect, it, vi } from "vitest";
import handler from "../../api/chat-feedback";
import { codeAt } from "../../server/admin";
import { bringQuery, type Row } from "../../server/db";
import type { ApiRequest, ApiResponse } from "../../server/http";
import { asksFirst } from "../../server/visits";

const SECRET = "GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ";
const HOST = { visits: "seiler.page", admin: "admin.seiler.page" };
let store: PGlite;
const rows = async (text: string, values: unknown[] = []) => (await store.query<Row>(text, values)).rows;
const call = async (where: "visits" | "admin", method: string, body: object = {}, headers: Record<string, string> = {}, more = "") => {
  const request = Object.assign(Readable.from([]), { method, url: `/api/chat-feedback?${where}=1${more}`, body, headers: { host: HOST[where], origin: `https://${HOST[where]}`, "x-vercel-ip-country": "US", "user-agent": "Mozilla/5.0 (iPhone)", "x-forwarded-for": `203.0.113.${Math.floor(Math.random() * 1e9)}`, ...headers } }) as unknown as ApiRequest;
  const set: Record<string, string | string[]> = {};
  let text = "";
  const response = { statusCode: 0, setHeader: (name: string, value: string | string[]) => { set[name] = value; }, end: (value: string) => { text = value; } } as unknown as ApiResponse;
  await handler(request, response);
  return { status: response.statusCode, cookie: [set["Set-Cookie"] ?? []].flat()[0] as string | undefined, cookies: [set["Set-Cookie"] ?? []].flat(), ...JSON.parse(text) as { note?: string | null; state?: string; daily?: unknown[] } };
};
const visit = (body: object, headers?: Record<string, string>) => call("visits", "POST", body, headers);
const page = { kind: "page", name: "/", said: null };

beforeAll(async () => { store = new PGlite(); await store.waitReady; });
beforeEach(async () => {
  await store.exec("drop table if exists site_visits; drop table if exists admin_door;");
  bringQuery(rows);
  vi.stubEnv("VERCEL_ENV", "production"); vi.stubEnv("ADMIN_SECRET", SECRET); vi.stubEnv("DATABASE_URL", "");
});
afterEach(() => { vi.unstubAllEnvs(); vi.useRealTimers(); });

it("tells people in the US, and sets the cookie right away", async () => {
  const answer = await visit({ ...page, from: "www.linkedin.com" }, { "x-forwarded-for": "203.0.113.9" });
  expect(answer).toMatchObject({ status: 200, note: "tell", on: true });
  expect(answer.cookie).toMatch(/^visitor=[0-9a-f-]{36}; Path=\/; Max-Age=15552000; HttpOnly; Secure; SameSite=Lax$/);
  const kept = await rows("select * from site_visits");
  expect(kept).toMatchObject([{ visitor: expect.any(String), kind: "page", name: "/", came_from: "linkedin.com", country: "US", device: "phone", live: true }]);
  expect(JSON.stringify(kept)).not.toContain("203.0.113.9");
});
it.each([["DE", ""], ["GB", ""], ["CH", ""], ["NO", ""], ["CA", "QC"], ["", ""]])("asks first in %s %s, with no cookie and no ID", async (country, region) => {
  // Neither a notice read elsewhere nor a preview's switch stands in for a yes.
  for (const said of [null, "seen"]) {
    const answer = await visit({ ...page, said, as: "tell" }, { "x-vercel-ip-country": country, "x-vercel-ip-country-region": region });
    expect(answer).toMatchObject({ note: "ask", on: false });
    expect(answer.cookie).toBeUndefined();
  }
  expect(await rows("select distinct visitor from site_visits")).toEqual([{ visitor: null }]);
});
it("remembers someone in Europe after a yes, without counting that page twice", async () => {
  await visit(page, { "x-vercel-ip-country": "FR" });
  const answer = await visit({ kind: "accept", name: "/", said: "yes" }, { "x-vercel-ip-country": "FR" });
  expect(answer).toMatchObject({ note: null, on: true });
  expect(answer.cookie).toContain("visitor=");
  expect(await rows("select kind, visitor is null as nobody from site_visits order by id")).toEqual([{ kind: "page", nobody: true }, { kind: "accept", nobody: false }]);
});
it("counts a no and the browser's own opt-out with no ID, even with an old cookie, and never counts a bot", async () => {
  const old = { cookie: "visitor=3f2a1b4c-5d6e-4f70-8a9b-0c1d2e3f4a5b" };
  for (const answer of [await visit({ ...page, said: "yes" }, { ...old, "sec-gpc": "1" }), await visit({ ...page, said: "no" }, old), await visit(page, { "user-agent": "Googlebot/2.1" })]) {
    expect(answer.note).toBeNull();
    expect(answer.cookie).toBeUndefined();
  }
  await visit({ kind: "question", name: "taiwan", said: "no" });
  expect(await rows("select kind, visitor from site_visits")).toEqual([{ kind: "page", visitor: null }, { kind: "page", visitor: null }]);
});
it("sets nothing on the live site with nowhere to keep visits", async () => {
  bringQuery(null);
  const answer = await visit(page);
  expect(answer.note).toBeNull();
  expect(answer.cookie).toBeUndefined();
});
it("keeps the same visitor, forgets them when they opt out, and clears what is too old", async () => {
  const id = "3f2a1b4c-5d6e-4f70-8a9b-0c1d2e3f4a5b";
  expect((await visit({ kind: "question", name: "taiwan", said: "seen" }, { cookie: `a=b; visitor=${id}` })).cookie).toBeUndefined();
  await rows("insert into site_visits (kind, name, live, at) values ('page', '/old', true, now() - interval '181 days')");
  await visit(page);
  expect(await rows("select count(*)::int as n from site_visits where name = '/old'")).toEqual([{ n: 0 }]);
  expect((await call("visits", "DELETE", {}, { cookie: `visitor=${id}` })).cookie).toContain("Max-Age=0");
  expect(await rows("select count(*)::int as n from site_visits where visitor = $1", [id])).toEqual([{ n: 0 }]);
});
it("takes only known pages and ids, never typed words, and only from this site", async () => {
  await visit(page);
  for (const [kind, name] of [["question", "Where does Isaac live?"], ["page", "/photos?album=x"], ["page", "/anything"], ["note", "/"]]) expect((await visit({ kind, name })).status).toBe(400);
  expect((await visit(page, { origin: "https://elsewhere.com" })).status).toBe(403);
  expect(await rows("select count(*)::int as n from site_visits")).toEqual([{ n: 1 }]);
});
it("knows Quebec from the rest of Canada", () => expect([asksFirst("CA", "QC"), asksFirst("CA", "ON"), asksFirst("TW"), asksFirst("XX")]).toEqual([true, false, false, true]));

// The admin page.
const step = () => Math.floor(Date.now() / 30_000);
const enter = (code: string) => call("admin", "POST", { code });
const wrong = () => String((Number(codeAt(SECRET, step())) + 1) % 1_000_000).padStart(6, "0");
const later = (minutes: number) => rows("update admin_door set locked_until = locked_until - $1 * interval '1 minute'", [minutes]);

it("makes the codes Google Authenticator does", () => {
  // The RFC's own examples, in six digits.
  expect([1, 37037036, 41152263].map(at => codeAt(SECRET, at))).toEqual(["287082", "081804", "005924"]);
});
it("opens for the right code, once, and shows nothing before", async () => {
  expect(await call("admin", "GET")).toEqual({ status: 401, cookie: undefined, cookies: [], state: "code" });
  const code = codeAt(SECRET, step());
  const { cookie } = await enter(code);
  expect(cookie).toMatch(/; Path=\/api\/admin; Max-Age=43200; HttpOnly; Secure; SameSite=Strict$/);
  expect((await enter(code)).state).toBe("wrong");
  const kept = cookie!.split(";")[0];
  expect((await call("admin", "GET", {}, { cookie: kept })).state).toBe("in");
  // Neither a longer stay nor another secret passes.
  expect((await call("admin", "GET", {}, { cookie: kept.replace(/=\d+/, `=${Date.now() + 9e9}`) })).status).toBe(401);
  vi.stubEnv("ADMIN_SECRET", "A".repeat(32));
  expect((await call("admin", "GET", {}, { cookie: kept })).status).toBe(401);
  vi.stubEnv("ADMIN_SECRET", SECRET);
  vi.useFakeTimers({ now: Date.now() + 13 * 3_600_000, toFake: ["Date"] });
  expect((await call("admin", "GET", {}, { cookie: kept })).status).toBe(401);
});
it("answers only at its own address once live, and keeps Isaac out of the count on both", async () => {
  for (const host of ["seiler.page", "www.seiler.page", "website.vercel.app"]) expect(await call("admin", "GET", {}, { host })).toMatchObject({ status: 404 });
  const { cookies } = await enter(codeAt(SECRET, step()));
  expect(cookies[0]).not.toContain("Domain");
  expect(cookies[1]).toBe("uncounted=1; Path=/; Max-Age=34560000; HttpOnly; Secure; SameSite=Lax; Domain=seiler.page");
  const answer = await visit(page, { cookie: "a=b; uncounted=1" });
  expect(answer).toMatchObject({ status: 200, note: null, cookies: [] });
  expect(await rows("select count(*)::int as n from site_visits")).toEqual([{ n: 0 }]);
  // What either side already knew of this browser goes, and nobody else's.
  const session = cookies[0].split(";")[0], id = "3f2a1b4c-5d6e-4f70-8a9b-0c1d2e3f4a5b";
  await visit(page);
  for (const open of [() => visit(page, { cookie: `visitor=${id}; uncounted=1` }), () => call("admin", "GET", {}, { cookie: `${session}; visitor=${id}` })]) {
    await visit(page, { cookie: `visitor=${id}` });
    expect((await open()).cookie).toMatch(/^(?:visitor=; .*Max-Age=0|uncounted=1)/);
    expect(await rows("select count(*)::int as n from site_visits")).toEqual([{ n: 1 }]);
  }
  // A preview answers wherever it is, and can still show the notes.
  vi.stubEnv("VERCEL_ENV", "preview");
  const preview = { host: "website.vercel.app", origin: "https://website.vercel.app" };
  expect((await call("admin", "GET", {}, preview)).state).toBe("code");
  expect((await visit({ ...page, as: "ask" }, { ...preview, cookie: "uncounted=1" })).note).toBe("ask");
});
it("pauses after wrong codes, for longer each time", async () => {
  // All at once, from different places, still only gets five.
  const states = (await Promise.all(Array.from({ length: 12 }, () => enter(wrong())))).map(({ state }) => state);
  expect(states.filter(state => state === "wrong")).toHaveLength(5);
  expect(states.filter(state => state === "locked")).toHaveLength(7);
  expect((await enter(codeAt(SECRET, step()))).state).toBe("locked");
  await later(16);
  for (let tries = 0; tries < 5; tries += 1) expect((await enter(wrong())).state).toBe("wrong");
  await later(16);
  expect((await enter(codeAt(SECRET, step()))).state).toBe("locked");
  await later(15);
  expect((await enter(codeAt(SECRET, step()))).state).toBe("in");
  expect(await rows("select misses, locked_until from admin_door")).toEqual([{ misses: 0, locked_until: null }]);
});
it("keeps a browser that has signed in before apart from the rest", async () => {
  vi.useFakeTimers({ now: Date.now(), toFake: ["Date"] });
  const soon = () => vi.setSystemTime(Date.now() + 61_000);
  const from = (cookie: string) => (code: string) => call("admin", "POST", { code }, { cookie });
  const { cookies } = await enter(codeAt(SECRET, step()));
  expect(cookies[2]).toMatch(/^admin_browser=.*; Path=\/api\/admin; Max-Age=15552000; HttpOnly; Secure; SameSite=Strict$/);
  const session = cookies[0].split(";")[0], known = cookies[2].split(";")[0], mine = from(known);
  // Alone it opens nothing.
  expect((await call("admin", "GET", {}, { cookie: known })).status).toBe(401);
  for (let tries = 0; tries < 5; tries += 1) expect((await enter(wrong())).state).toBe("wrong");
  soon();
  const code = codeAt(SECRET, step());
  expect((await enter(code)).state).toBe("locked");
  const again = await mine(code);
  expect(again.state).toBe("in");
  // It stays the same browser, and nobody else gets more tries out of it.
  expect(again.cookies[2].split(".")[0]).toBe(known.split(".")[0]);
  expect((await enter(codeAt(SECRET, step()))).state).toBe("locked");
  // A code still works once, wherever it was used.
  expect((await mine(code)).state).toBe("wrong");
  // A changed or expired one is a stranger's.
  for (const made of [known.slice(0, -1) + (known.endsWith("0") ? "1" : "0"), known.replace(/=[^.]+/, "=someone"), known.replace(/\.\d+\./, `.${Date.now() + 9e10}.`), "admin_browser=x"]) expect((await from(made)(code)).state).toBe("locked");
  // It has limits of its own.
  const states = (await Promise.all(Array.from({ length: 8 }, () => mine(wrong())))).map(({ state }) => state);
  expect(states.filter(state => state === "locked").length).toBeGreaterThanOrEqual(4);
  // A browser that is already signed in is remembered too, without becoming a new one each time.
  const visited = await call("admin", "GET", {}, { cookie: `${session}; ${known}` });
  expect(visited.cookies[1].split(".")[0]).toBe(known.split(".")[0]);
  expect((await call("admin", "GET", {}, { cookie: session })).cookies[1]).toMatch(/^admin_browser=/);
  vi.setSystemTime(Date.now() + 181 * 86_400_000);
  await rows("update admin_door set locked_until = now() + interval '1 day'");
  expect((await mine(codeAt(SECRET, step()))).state).toBe("locked");
});
it("stays shut until it is set up, and with a weak secret", async () => {
  vi.stubEnv("ADMIN_SECRET", "HELLO");
  expect(await enter("123456")).toMatchObject({ status: 503, state: "setup", secret: false, database: true });
  vi.stubEnv("ADMIN_SECRET", SECRET);
  bringQuery(null);
  expect(await call("admin", "GET")).toMatchObject({ state: "setup", secret: true, database: false });
  expect((await call("admin", "POST", { code: "123456" }, { origin: "https://elsewhere.com" })).status).toBe(403);
});
it("adds up the numbers", async () => {
  await visit(page);
  const add = (visitor: string | null, kind: string, name: string, from: string | null, daysAgo: number, live = true) => rows("insert into site_visits (visitor, kind, name, came_from, country, device, live, at) values ($1, $2, $3, $4, 'US', 'phone', $5, now() - $6 * interval '1 day')", [visitor, kind, name, from, live, daysAgo]);
  const back = "3f2a1b4c-5d6e-4f70-8a9b-0c1d2e3f4a5b";
  await add(back, "page", "/", "linkedin.com", 10);
  await add(back, "page", "/work", null, 2);
  await add(back, "question", "taiwan", null, 2);
  await add(null, "page", "/work", "linkedin.com", 1);
  await add(null, "page", "/about", null, 60);
  await add(null, "page", "/photos", null, 1, false);
  const { cookie } = await enter(codeAt(SECRET, step()));
  const numbers = await call("admin", "GET", {}, { cookie: cookie!.split(";")[0] }, "&days=7");
  expect(numbers).toMatchObject({
    days: 7, totals: { views: 3, phones: 3, visitors: 2, returning: 1 }, pages: [{ name: "/work", count: 2 }, { name: "/", count: 1 }],
    sources: [{ name: "linkedin.com", count: 1 }], questions: [{ name: "taiwan", count: 1 }],
    returning: [{ from: "linkedin.com", days: 2, pages: ["/", "/work"] }],
  });
  expect(numbers.daily).toHaveLength(7);
  expect((numbers.daily as { views: number }[]).reduce((sum, { views }) => sum + views, 0)).toBe(3);
});
