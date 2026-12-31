// @vitest-environment node
import { PGlite } from "@electric-sql/pglite";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import chatHandler from "../../api/chat";
import { resetBudget, takeAiCall } from "../../server/ai-budget";
import { bringQuery, type Row } from "../../server/db";
import type { ApiRequest, ApiResponse } from "../../server/http";

const store = new PGlite();
const rows = async (text: string, values: unknown[] = []) => (await store.query<Row>(text, values)).rows;
beforeEach(async () => { await store.exec("drop table if exists ai_calls"); resetBudget(); vi.stubEnv("DATABASE_URL", ""); vi.stubEnv("TYPESAFE_API_KEY", ""); bringQuery(rows); });
afterEach(() => { bringQuery(null); vi.unstubAllEnvs(); vi.unstubAllGlobals(); vi.useRealTimers(); vi.restoreAllMocks(); });
const take = async (times: number) => (await Promise.all(Array.from({ length: times }, takeAiCall))).filter(Boolean).length;
let visitor = 0;
const ask = async (content = "Tell me about soup") => {
  let body = "";
  const response = { statusCode: 0, setHeader: vi.fn(), end: (text: string) => { body = text; } } as unknown as ApiResponse;
  await chatHandler({ method: "POST", headers: { "x-forwarded-for": `198.51.100.${visitor++}` }, body: { brief: true, messages: [{ role: "user", content }] } } as unknown as ApiRequest, response);
  return JSON.parse(body) as { model: string; message: string };
};

it("stops at 100 a day however many ask at once, and starts again the next day", async () => {
  expect(await take(130)).toBe(100);
  expect(await rows("select used from ai_calls")).toEqual([{ used: 100 }]);
  vi.useFakeTimers({ toFake: ["Date"], now: Date.now() + 86_400_000 });
  expect(await takeAiCall()).toBe(true);
});

it("can be set lower, never higher", async () => {
  vi.stubEnv("CHAT_DAILY_CALL_LIMIT", "3");
  expect(await take(9)).toBe(3);
  vi.stubEnv("CHAT_DAILY_CALL_LIMIT", "5000");
  expect(await take(130)).toBe(97);
});

it("keeps to a few without a database, and to none when the database can't be read", async () => {
  bringQuery(null);
  expect(await take(50)).toBe(20);
  vi.spyOn(console, "warn").mockImplementation(() => undefined);
  bringQuery(async () => { throw new Error("asleep"); });
  expect(await takeAiCall()).toBe(false);
});

it("counts the cover as well, then answers from the site once the day is spent", async () => {
  vi.stubEnv("TINKER_API_KEY", "a"); vi.stubEnv("MISTRAL_API_KEY", "b"); vi.stubEnv("CHAT_DAILY_CALL_LIMIT", "3");
  vi.spyOn(console, "warn").mockImplementation(() => undefined);
  const fetcher = vi.fn(async (url: string) => url.includes("thinkingmachines") ? new Response("{}", { status: 503 })
    : new Response(JSON.stringify({ choices: [{ message: { content: JSON.stringify({ answer: "Soup is good.", confidence: "high", evidence_ids: [], suggested_questions: [], reaction: "none" }) } }] })));
  vi.stubGlobal("fetch", fetcher);
  expect((await ask()).model).toBe("mistral-small-2603");
  expect((await ask()).model).toBe("retrieval-only");
  expect(fetcher).toHaveBeenCalledTimes(3);
  expect(await ask("hello")).toMatchObject({ model: "retrieval-only", message: expect.stringMatching(/^H/) });
  expect((await ask("What did Isaac do in Taiwan?")).message).toMatch(/20 educators/);
  expect(fetcher).toHaveBeenCalledTimes(3);
});
