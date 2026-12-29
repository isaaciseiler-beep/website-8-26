import { Readable } from "node:stream";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { createPauseDetector, toWav } from "@/lib/voice";

const post = (body: Uint8Array, headers: Record<string, string> = {}, ip = "1.1.1.1") => Object.assign(Readable.from([Buffer.from(body)]), {
  method: "POST", headers: { host: "seiler.page", origin: "https://seiler.page", "x-forwarded-for": ip, ...headers },
});
const send = async (request: unknown) => {
  const { default: handler } = await import("../../api/transcribe");
  let body = "";
  const response = { statusCode: 0, setHeader() {}, end(text: string) { body = text; } };
  await handler(request as never, response as never);
  return { status: response.statusCode, body: JSON.parse(body) };
};
const second = () => new Uint8Array(toWav(new Float32Array(16_000).fill(0.2)));

beforeEach(() => { vi.resetModules(); vi.stubEnv("MISTRAL_API_KEY", "test-key"); });
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

it("sends one recording to Mistral and returns only the words", async () => {
  const fetcher = vi.fn().mockResolvedValue(new Response(JSON.stringify({ text: " What did Isaac  do? ", usage: {} })));
  vi.stubGlobal("fetch", fetcher);
  expect(await send(post(second()))).toEqual({ status: 200, body: { text: "What did Isaac do?" } });
  const [url, options] = fetcher.mock.calls[0];
  expect(url).toBe("https://api.mistral.ai/v1/audio/transcriptions");
  expect(options.body.get("model")).toBe("voxtral-mini-transcribe-3");
  expect(options.body.get("file").size).toBe(second().length);
});

it("turns away other sites, long recordings, other files and a missing key before spending anything", async () => {
  const fetcher = vi.fn();
  vi.stubGlobal("fetch", fetcher);
  expect((await send(post(second(), { origin: "https://example.com" }))).status).toBe(403);
  expect((await send(post(new Uint8Array(32_000 * 40)))).status).toBe(413);
  expect((await send(post(new Uint8Array(32_000)))).status).toBe(400);
  vi.stubEnv("MISTRAL_API_KEY", "");
  expect((await send(post(second()))).status).toBe(503);
  expect(fetcher).not.toHaveBeenCalled();
});

it("limits each visitor and the day", async () => {
  vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ text: "Hi" }))));
  for (let i = 0; i < 8; i++) expect((await send(post(second()))).status).toBe(200);
  expect((await send(post(second()))).status).toBe(429);
  expect((await send(post(second(), {}, "2.2.2.2"))).status).toBe(200);
  vi.stubEnv("TRANSCRIBE_DAILY_CALL_LIMIT", "9");
  expect((await send(post(second(), {}, "3.3.3.3"))).status).toBe(429);
});

it("hides the provider's error", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.stubGlobal("fetch", vi.fn(async () => new Response("secret detail", { status: 401 })));
  expect(await send(post(second()))).toEqual({ status: 502, body: { error: "Voice is unavailable." } });
});

it("stops after a pause, waits through a breath, and gives up on silence", () => {
  const run = (level: (at: number) => number) => {
    const decide = createPauseDetector();
    for (let at = 0; at <= 40_000; at += 50) { const next = decide(level(at), at); if (next !== "listen") return [next, at]; }
  };
  expect(run(at => at > 500 && at < 2000 || at > 2800 && at < 4000 ? 0.15 : 0.004)).toEqual(["stop", 5600]);
  expect(run(() => 0.004)).toEqual(["quiet", 7050]);
  // A steady fan is not speech, and one bump is not either.
  expect(run(at => at === 1000 ? 0.4 : 0.02)?.[0]).toBe("quiet");
  expect(run(at => at % 1000 < 500 ? 0.2 : 0.004)).toEqual(["stop", 30_050]);
});
