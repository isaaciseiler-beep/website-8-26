import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import chatHandler from "../../api/chat";
import type { ApiRequest, ApiResponse } from "../../server/http";
import { jevAnswer } from "../../server/jev-answer";
import { ANSWER_CHOICES } from "@/lib/answerChoices";
import { namedAnswer } from "@/lib/suggestions";

const picks = (choice: string, probability = .95, rest = {}) => new Response(JSON.stringify({ model: "jev", answers: { answer: { type: "choice", choice, probabilities: { [choice]: probability, ...rest } } } }));
const post = async (question: string, body = {}) => {
  let sent = "";
  await chatHandler({ method: "POST", body: { brief: true, messages: [{ role: "user", content: question }], ...body } } as ApiRequest,
    { statusCode: 0, setHeader: () => undefined, end: (text: string) => { sent = text; } } as unknown as ApiResponse);
  return JSON.parse(sent) as { message: string; answer?: string; model: string };
};
beforeEach(() => { vi.stubEnv("TYPESAFE_API_KEY", "test-only"); vi.stubEnv("MISTRAL_API_KEY", "test-only"); vi.stubEnv("TINKER_API_KEY", ""); vi.spyOn(console, "warn").mockImplementation(() => undefined); vi.spyOn(console, "info").mockImplementation(() => undefined); });
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

describe("matching a loose question to a written answer", () => {
  it("names only answers that exist", () => {
    for (const [name, { ask }] of Object.entries(ANSWER_CHOICES)) expect(namedAnswer(name, "")?.ask, name).toBe(ask);
    expect(namedAnswer("constructor", "")).toBeUndefined();
    expect(namedAnswer("one_state", "is Washington, DC any good?")?.pick).toBe("District of Columbia");
  });
  it("takes the AI's place only when it is sure", async () => {
    const fetcher = vi.fn(async (_url: string, _init: RequestInit) => picks("state_gaps"));
    vi.stubGlobal("fetch", fetcher);
    expect(await post("where are governments dropping the ball")).toMatchObject({ answer: "state_gaps", model: "jev" });
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(String(fetcher.mock.calls[0][0])).toContain("typesafe.ai");
    fetcher.mockImplementation(async url => url.includes("typesafe") ? picks("state_gaps", .5) : new Response("{}", { status: 500 }));
    expect((await post("where are governments dropping the ball")).answer).toBeUndefined();
    expect(fetcher.mock.calls.some(([url]) => url.includes("mistral"))).toBe(true);
  });
  it("leaves a question of judgment to the AI, unless the site measured it", async () => {
    vi.stubGlobal("fetch", vi.fn(async (url: string) => url.includes("typesafe") ? picks("press_story") : new Response("{}", { status: 500 })));
    const reply = await post("whats the most significant coverage he secured");
    expect(reply.answer).toBeUndefined();
    expect(reply.message).toMatch(/child labor/);
    vi.stubGlobal("fetch", vi.fn(async () => picks("state_leaders")));
    expect((await post("which states are best at this")).answer).toBe("state_leaders");
  });
  it("lets two close answers share the weight, but not with none of them", async () => {
    const fetcher = vi.fn(async () => picks("press_story", .6, { other_press: .3, something_else: .1 }));
    vi.stubGlobal("fetch", fetcher);
    expect((await post("did newspapers write about any of this")).message).toContain(ANSWER_CHOICES.press_story.ask);
    fetcher.mockImplementation(async () => picks("press_story", .6, { something_else: .4 }));
    expect(await jevAnswer("did newspapers write about any of this")).toBeUndefined();
  });
  it("takes the odds real questions got, and leaves a coin toss to the AI", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => picks("state_gaps", .68, { something_else: .31 })));
    expect(await jevAnswer("where are governments dropping the ball on this")).toBe("state_gaps");
    vi.stubGlobal("fetch", vi.fn(async () => picks("state_gaps", .55, { something_else: .45 })));
    expect(await jevAnswer("where are governments dropping the ball on this")).toBeUndefined();
  });
  it("leaves out what was already shown, and turns down invented names", async () => {
    const fetcher = vi.fn(async (_url: string, _init: RequestInit) => picks("photos"));
    vi.stubGlobal("fetch", fetcher);
    expect(await jevAnswer("pretty pictures?", undefined, [ANSWER_CHOICES.photos.ask])).toBeUndefined();
    expect(Object.keys(JSON.parse(fetcher.mock.calls[0][1].body as string).questions.answer.criteria)).not.toContain("photos");
    fetcher.mockResolvedValue(picks("invented"));
    expect(await jevAnswer("anything")).toBeUndefined();
  });
  it("never asks about a note, or without a key", async () => {
    const fetcher = vi.fn(async (_url: string, _init: RequestInit) => new Response("{}", { status: 500 }));
    vi.stubGlobal("fetch", fetcher);
    await post("I want to send Isaac a message");
    vi.stubEnv("TYPESAFE_API_KEY", "");
    await post("where are governments dropping the ball");
    expect(fetcher.mock.calls.some(([url]) => url.includes("typesafe"))).toBe(false);
  });
  it("stays out of tests that ask for one AI by name", async () => {
    const fetcher = vi.fn(async (_url: string, _init: RequestInit) => new Response("{}", { status: 500 }));
    vi.stubGlobal("fetch", fetcher);
    vi.stubEnv("VERCEL_ENV", "preview");
    await post("where are governments dropping the ball", { mind: "mistral" });
    expect(fetcher.mock.calls.map(([url]) => url).join()).not.toContain("typesafe");
  });
  it("gives up on a slow or broken service", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("private", { status: 429 })));
    expect(await jevAnswer("one")).toBeUndefined();
    vi.stubGlobal("fetch", vi.fn(() => new Promise<Response>(() => undefined)));
    const start = Date.now();
    expect(await jevAnswer("two")).toBeUndefined();
    expect(Date.now() - start).toBeLessThan(1200);
  });
});
