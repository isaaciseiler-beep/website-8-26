import { afterEach, expect, it, vi } from "vitest";
import chatHandler from "../../api/chat";
import type { ApiRequest, ApiResponse } from "../../server/http";
import { readInkling } from "../../server/inkling";

afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });
const ask = async (content = "What did Isaac do in Taiwan?", extra: Record<string, unknown> = {}) => {
  let body = "";
  const response = { statusCode: 0, setHeader: vi.fn(), end: (text: string) => { body = text; } } as unknown as ApiResponse;
  await chatHandler({ method: "POST", body: { brief: true, messages: [{ role: "user", content }], ...extra } } as ApiRequest, response);
  return JSON.parse(body);
};
const said = (content: string, finish_reason = "stop") => new Response(JSON.stringify({ choices: [{ finish_reason, message: { content } }] }));

it("takes the notes off the end of a reply, and only the end", () => {
  expect(readInkling("Isaac ran a lab.\n\nSOURCES: [bio], contact\nREACTION: Heart.")).toMatchObject({ answer: "Isaac ran a lab.", evidence_ids: ["bio", "contact"], reaction: "heart" });
  expect(readInkling("Sources: say hi.\nThat was a joke.").answer).toBe("Sources: say hi.\nThat was a joke.");
  expect(readInkling("SOURCES: bio").answer).toBe("");
});

it("asks Inkling first, in plain text, with as little thinking as it allows", async () => {
  vi.stubEnv("TINKER_API_KEY", "tinker-key"); vi.stubEnv("MISTRAL_API_KEY", "mistral-key");
  const fetcher = vi.fn(async (_url: string, _init: RequestInit) => said("Isaac ran a ChatGPT lab for 20 teachers.\nSOURCES: fulbright-focus-group-sponsored-by-openai"));
  vi.stubGlobal("fetch", fetcher);
  const reply = await ask();
  expect(reply).toMatchObject({ message: "Isaac ran a ChatGPT lab for 20 teachers.", mode: "reasoning", model: "thinkingmachines/Inkling-2-Mini:peft:262144:serving" });
  expect(reply.sources[0].id).toBe("fulbright-focus-group-sponsored-by-openai");
  expect(fetcher).toHaveBeenCalledTimes(1);
  expect(fetcher.mock.calls[0][0]).toContain("serving.thinkingmachines.dev");
  const sent = JSON.parse(String(fetcher.mock.calls[0][1].body));
  expect(sent.reasoning_effort).toBe("none");
  expect(sent).not.toHaveProperty("response_format");
});

it.each([["is down", () => new Response("{}", { status: 503 })], ["is cut off", () => said("Isaac ran", "length")], ["says nothing", () => said("")]])("lets Mistral cover when Inkling %s", async (_name, inkling) => {
  vi.stubEnv("TINKER_API_KEY", "tinker-key"); vi.stubEnv("MISTRAL_API_KEY", "mistral-key");
  const fetcher = vi.fn(async (url: string, _init: RequestInit) => url.includes("thinkingmachines") ? inkling() : said(JSON.stringify({ answer: "Mistral here.", confidence: "high", evidence_ids: [], suggested_questions: [], reaction: "none" })));
  vi.stubGlobal("fetch", fetcher);
  expect(await ask()).toMatchObject({ message: "Mistral here.", model: "mistral-small-2603" });
  // Each provider only ever sees its own key.
  for (const [url, init] of fetcher.mock.calls) expect((init.headers as Record<string, string>).Authorization).toBe(url.includes("thinkingmachines") ? "Bearer tinker-key" : "Bearer mistral-key");
});

it("falls back to published words when Inkling is alone and down", async () => {
  vi.stubEnv("TINKER_API_KEY", "tinker-key"); vi.stubEnv("MISTRAL_API_KEY", "");
  vi.stubGlobal("fetch", vi.fn(async () => { throw new Error("timeout"); }));
  expect(await ask()).toMatchObject({ mode: "fallback", model: "retrieval-only" });
});

it("lets a test skip Inkling on a preview, and never on the live site", async () => {
  vi.stubEnv("TINKER_API_KEY", "tinker-key"); vi.stubEnv("MISTRAL_API_KEY", "mistral-key");
  const fetcher = vi.fn(async (url: string) => url.includes("thinkingmachines") ? said("Inkling here.") : said(JSON.stringify({ answer: "Mistral here.", confidence: "high", evidence_ids: [], suggested_questions: [], reaction: "none" })));
  vi.stubGlobal("fetch", fetcher);
  vi.stubEnv("VERCEL_ENV", "preview");
  expect((await ask(undefined, { mind: "mistral" })).message).toBe("Mistral here.");
  expect(fetcher).toHaveBeenCalledTimes(1);
  expect((await ask()).message).toBe("Inkling here.");
  vi.stubEnv("VERCEL_ENV", "production");
  expect((await ask(undefined, { mind: "mistral" })).message).toBe("Inkling here.");
});

it("logs why an account was refused, without the key or the question", async () => {
  vi.stubEnv("TINKER_API_KEY", "tinker-key"); vi.stubEnv("MISTRAL_API_KEY", "");
  const warned = vi.spyOn(console, "warn").mockImplementation(() => undefined);
  const refuse = (text: string, status = 403) => vi.stubGlobal("fetch", vi.fn(async () => new Response(text, { status })));
  refuse("Accept the addendum first. Key: tinker-key"); await ask();
  expect(warned.mock.calls[0][0]).toContain("Inkling returned 403: Accept the addendum first. Key: [key]");
  refuse("Can't answer: What did Isaac do in Taiwan?"); await ask();
  refuse("Bad request: secret", 400); await ask();
  expect(warned.mock.calls.slice(1).join(" ")).not.toMatch(/Taiwan|secret/);
  warned.mockRestore();
});
