import { afterEach, expect, it, vi } from "vitest";
import chatHandler from "../../api/chat";
import composeHandler from "../../api/compose";
import intentHandler from "../../api/intent";
import type { ApiRequest, ApiResponse } from "../../server/http";
import { withoutPrivateDetails } from "../../server/private-details";
import { visitorLimit } from "../../server/visitor-limit";
import { blankBlock } from "@/lib/genui";
import { CONTENT_VERSION } from "@/lib/canvas";
import { sealOnQuestion } from "@/lib/localSeal";

afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });
type Handler = (request: ApiRequest, response: ApiResponse) => Promise<unknown>;
const call = async (handler: Handler, request: Record<string, unknown>) => {
  let body = "";
  const response = { statusCode: 0, setHeader: vi.fn(), on: vi.fn(), off: vi.fn(), write: (text: string) => { body += text; }, end: (text = "") => { body += text; } };
  await handler({ method: "POST", headers: { host: "seiler.page" }, socket: {}, ...request } as unknown as ApiRequest, response as unknown as ApiResponse);
  return { status: response.statusCode, body };
};
const listen = () => { const said: unknown[] = []; for (const how of ["info", "warn", "error", "log"] as const) vi.spyOn(console, how).mockImplementation((...all) => { said.push(...all); }); return () => said.join(" "); };

it("keeps a question, and any fingerprint of it, out of the logs", async () => {
  vi.stubEnv("MISTRAL_API_KEY", "mistral-key"); vi.stubEnv("TINKER_API_KEY", "tinker-key"); vi.stubEnv("TYPESAFE_API_KEY", "");
  const logged = listen();
  // A provider's broken reply can quote the conversation too.
  vi.stubGlobal("fetch", vi.fn(async () => new Response("pelican secrets are not JSON")));
  expect((await call(chatHandler, { body: { brief: true, messages: [{ role: "user", content: "Tell me about pelican secrets" }] } })).status).toBe(200);
  expect(logged()).toContain("assistant.response");
  expect(logged()).not.toMatch(/pelican|hash/i);
});

it("answers a broken request without logging it", async () => {
  const logged = listen();
  expect((await call(chatHandler, { body: "pelican {" })).status).toBe(400);
  expect((await call(chatHandler, { headers: { "content-length": "9000000" }, body: { messages: [] } })).status).toBe(400);
  expect(logged()).toBe("");
});

it("doesn't answer for another website", async () => {
  const body = { brief: true, messages: [{ role: "user", content: "hi" }] };
  expect((await call(chatHandler, { headers: { host: "seiler.page", origin: "https://evil.example" }, body })).status).toBe(403);
  expect((await call(chatHandler, { headers: { host: "seiler.page", origin: "https://seiler.page" }, body })).status).toBe(200);
});

it("takes private details out before any AI company reads a message", async () => {
  vi.stubEnv("TINKER_API_KEY", "tinker-key"); vi.stubEnv("MISTRAL_API_KEY", ""); vi.stubEnv("TYPESAFE_API_KEY", "jev-key");
  listen();
  const fetcher = vi.fn(async (_url: string, _init: RequestInit) => new Response("{}"));
  vi.stubGlobal("fetch", fetcher);
  await call(chatHandler, { body: { brief: true, messages: [{ role: "user", content: "I'm dana@example.com, 206-555-0142. What is a pelican?" }] } });
  expect(fetcher.mock.calls.map(([url]) => new URL(url).hostname)).toEqual(expect.arrayContaining(["api.typesafe.ai", "serving.thinkingmachines.dev"]));
  const sent = fetcher.mock.calls.map(([, init]) => String(init.body)).join(" ");
  expect(sent).toContain("[email], [phone number]. What is a pelican?");
  expect(sent).not.toMatch(/dana@|555-0142/);
});

it("knows a private detail from an ordinary number", () => {
  expect(withoutPrivateDetails("Call +44 20 7946 0958 or (206) 555-0142, card 4111 1111 1111 1111, SSN 078-05-1120")).toBe("Call [phone number] or [phone number], card [card number], SSN [ID number]");
  for (const same of ["From 2019-2023, 1,234,567 people", "What is 1234567890 * 2?", "isaaciseiler@gmail.com", "On 2026-12-31 at 10:30", "1 + 200 300 400", "pi is 3.14159265358979"]) expect(withoutPrivateDetails(same)).toBe(same);
});

it("spends one budget at every door that costs money", async () => {
  vi.stubEnv("CHAT_DAILY_CALL_LIMIT", "0"); vi.stubEnv("TYPESAFE_API_KEY", "jev-key");
  listen();
  const fetcher = vi.fn(async () => new Response("{}"));
  vi.stubGlobal("fetch", fetcher);
  const spec = { blocks: [{ ...blankBlock("benchmark"), layout: "benchmark-compare", states: ["Michigan", "California"] }] };
  const draft = { draft: "How did the thesis interviews get coded?", revision: 1, contentVersion: CONTENT_VERSION };
  vi.stubEnv("MISTRAL_API_KEY", "");
  expect(JSON.parse((await call(intentHandler, { body: draft })).body).reason).toBe("daily_limit");
  vi.stubEnv("MISTRAL_API_KEY", "mistral-key");
  expect((await call(composeHandler, { body: { ...draft, current: spec, proposed: spec } })).status).toBe(429);
  expect(fetcher).not.toHaveBeenCalled();
});

it("gives one visitor only a share of the day", () => {
  const allow = visitorLimit({ perMinute: 100, perDay: 100, each: 2, dailySetting: "NOT_SET" });
  const from = (address: string) => ({ headers: { "x-forwarded-for": address } }) as unknown as ApiRequest;
  expect([1, 2, 3].map(() => allow(from("203.0.113.1")))).toEqual([true, true, false]);
  expect(allow(from("203.0.113.2"))).toBe(true);
});

it("takes the internet away from the local model before its first question", () => {
  class Files { add() { return "saved"; } match() { return "read"; } }
  const scope: Record<string, unknown> = { fetch: () => "online", WebSocket: class {}, XMLHttpRequest: class {}, Cache: Files };
  const sealed = sealOnQuestion(scope);
  sealed({ kind: "reload" });
  expect((scope.fetch as () => string)()).toBe("online");
  sealed({ kind: "chatCompletionNonStreaming" });
  expect(scope.fetch).toThrow("can't use the internet");
  expect(() => new (scope.WebSocket as new () => unknown)()).toThrow();
  expect(() => { scope.fetch = () => "online"; }).toThrow();
  expect(() => new Files().add()).toThrow();
  expect(new Files().match()).toBe("read");
});
