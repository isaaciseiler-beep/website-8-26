import { Readable } from "node:stream";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { ApiRequest, ApiResponse } from "../../server/http";

const calls: { insert: Record<string, unknown>[]; removed: [string, unknown][] } = { insert: [], removed: [] };
vi.mock("@supabase/supabase-js", () => ({ createClient: () => ({ from: () => ({
  insert: async (row: Record<string, unknown>) => { calls.insert.push(row); return { error: null }; },
  delete: () => ({ eq: async (_: string, id: unknown) => { calls.removed.push(["eq", id]); return { error: null }; }, lt: async (_: string, at: unknown) => { calls.removed.push(["lt", at]); return { error: null }; } }),
}) }) }));
import handler from "../../api/chat-feedback";
import { asksFirst } from "../../server/visits";

const ask = async (body: object, headers: Record<string, string> = {}, method = "POST") => {
  const request = Object.assign(Readable.from([]), { method, url: "/api/chat-feedback?visits=1", body, headers: { host: "seiler.page", origin: "https://seiler.page", "x-vercel-ip-country": "US", "user-agent": "Mozilla/5.0 (iPhone)", ...headers } }) as unknown as ApiRequest;
  const set: Record<string, string> = {};
  let text = "";
  const response = { statusCode: 0, setHeader: (name: string, value: string) => { set[name] = value; }, end: (value: string) => { text = value; } } as unknown as ApiResponse;
  await handler(request, response);
  return { status: response.statusCode, cookie: set["Set-Cookie"], ...JSON.parse(text) as { note?: string | null; on?: boolean } };
};
const page = { kind: "page", name: "/", said: null };

beforeEach(() => {
  calls.insert = []; calls.removed = [];
  vi.stubEnv("VERCEL_ENV", "production"); vi.stubEnv("SUPABASE_URL", "https://x.supabase.co"); vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "key");
});
afterEach(() => vi.unstubAllEnvs());

it("tells people in the US, and sets the cookie right away", async () => {
  const answer = await ask({ ...page, from: "www.linkedin.com" }, { "x-forwarded-for": "203.0.113.9" });
  expect(answer).toMatchObject({ status: 200, note: "tell", on: true });
  expect(answer.cookie).toMatch(/^visitor=[0-9a-f-]{36}; Path=\/; Max-Age=15552000; HttpOnly; Secure; SameSite=Lax$/);
  expect(calls.insert).toEqual([{ visitor: expect.any(String), kind: "page", name: "/", came_from: "www.linkedin.com", country: "US", device: "phone", live: true }]);
  expect(JSON.stringify(calls.insert)).not.toContain("203.0.113.9");
});
it.each([["DE", ""], ["GB", ""], ["CH", ""], ["NO", ""], ["CA", "QC"], ["", ""]])("asks first in %s %s, with no cookie and nothing stored", async (country, region) => {
  // Neither a dismissed notice nor a preview's switch stands in for a yes.
  for (const said of [null, "seen"]) {
    const answer = await ask({ ...page, said, as: "tell" }, { "x-vercel-ip-country": country, "x-vercel-ip-country-region": region });
    expect(answer).toMatchObject({ note: "ask" });
    expect(answer.cookie).toBeUndefined();
  }
  expect(calls.insert).toEqual([]);
});
it("counts someone in Europe after a yes", async () => {
  const answer = await ask({ ...page, said: "yes" }, { "x-vercel-ip-country": "FR" });
  expect(answer).toMatchObject({ note: null, on: true });
  expect(answer.cookie).toContain("visitor=");
  expect(calls.insert).toHaveLength(1);
});
it("sets nothing for the browser's own opt-out, a no, or a bot", async () => {
  for (const answer of [await ask({ ...page, said: "yes" }, { "sec-gpc": "1" }), await ask({ ...page, said: "no" }), await ask(page, { "user-agent": "Googlebot/2.1" })]) {
    expect(answer.note).toBeNull();
    expect(answer.cookie).toBeUndefined();
  }
  expect(calls.insert).toEqual([]);
});
it("sets nothing on the live site with nowhere to keep visits", async () => {
  vi.stubEnv("SUPABASE_URL", "");
  const answer = await ask(page);
  expect(answer.note).toBeNull();
  expect(answer.cookie).toBeUndefined();
});
it("keeps the same visitor, and forgets them when they opt out", async () => {
  const id = "3f2a1b4c-5d6e-4f70-8a9b-0c1d2e3f4a5b";
  const again = await ask({ kind: "question", name: "taiwan", said: "seen" }, { cookie: `a=b; visitor=${id}` });
  expect(again.cookie).toBeUndefined();
  expect(calls.insert[0]).toMatchObject({ visitor: id, kind: "question", name: "taiwan" });
  const out = await ask({}, { cookie: `visitor=${id}` }, "DELETE");
  expect(out.cookie).toContain("Max-Age=0");
  expect(calls.removed).toEqual([["eq", id]]);
});
it("takes only known pages and ids, never typed words, and only from this site", async () => {
  for (const [kind, name] of [["question", "Where does Isaac live?"], ["page", "/photos?album=x"], ["page", "/anything"], ["note", "/"]]) expect((await ask({ kind, name })).status).toBe(400);
  expect((await ask(page, { origin: "https://elsewhere.com" })).status).toBe(403);
  expect(calls.insert).toEqual([]);
});
it("knows Quebec from the rest of Canada", () => expect([asksFirst("CA", "QC"), asksFirst("CA", "ON"), asksFirst("TW"), asksFirst("XX")]).toEqual([true, false, false, true]));
