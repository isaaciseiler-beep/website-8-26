import { afterEach, describe, expect, it, vi } from "vitest";
import chatHandler from "../../api/chat";
import type { ApiRequest, ApiResponse } from "../../server/http";

describe("chat API", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("returns one focused public result when a key is unavailable", async () => {
    vi.stubEnv("MISTRAL_API_KEY", "");

    let responseBody = "";
    const headers = new Map<string, string>();
    const response = {
      statusCode: 0,
      setHeader: (name: string, value: string) => headers.set(name, value),
      end: (body: string) => {
        responseBody = body;
      },
    } as unknown as ApiResponse;
    const request = {
      method: "POST",
      body: { messages: [{ role: "user", content: "What is Isaac working on now?" }] },
    } as ApiRequest;

    await chatHandler(request, response);

    const payload = JSON.parse(responseBody) as { message: string; sources: unknown[] };
    expect(response.statusCode).toBe(200);
    expect(headers.get("Cache-Control")).toBe("no-store");
    expect(payload.sources).toHaveLength(1);
    expect(payload.message).toContain("Summation");
    expect(payload.message).not.toContain("ChatGPT Lab");
  });

  it("turns rendered page text into a human fallback summary", async () => {
    vi.stubEnv("MISTRAL_API_KEY", "");
    let responseBody = "";
    const response = {
      statusCode: 0,
      setHeader: vi.fn(),
      end: (body: string) => { responseBody = body; },
    } as unknown as ApiResponse;

    await chatHandler({
      method: "POST",
      body: {
        messages: [{ role: "user", content: "Summarize this page in one sentence." }],
        pageContext: {
          route: "/",
          pageType: "home",
          title: "Isaac Seiler",
          summary: "",
          headings: ["Isaac Seiler", "Work"],
          facts: [],
          visibleText: "Isaac Seiler I'm on the team at Summation, helping tell the story of how AI is changing the way people work. My background spans government and large enterprise.",
          links: [],
        },
      },
    } as ApiRequest, response);

    const payload = JSON.parse(responseBody);
    expect(response.statusCode).toBe(200);
    expect(payload.mode).toBe("fallback");
    expect(payload.message).toContain("Summation");
    expect(payload.message).not.toContain("Route:");
    expect(payload.message).not.toContain("Page type:");
  });

  it("sends the question and published evidence to Mistral, and returns its answer", async () => {
    vi.stubEnv("MISTRAL_API_KEY", "test-key");
    const fetchMock = vi.fn(async (_url: string, _init: RequestInit) => new Response(JSON.stringify({
      choices: [{ message: { content: JSON.stringify({
        answer: "A concise page summary.", confidence: "high", evidence_ids: ["current-page", "made-up"], suggested_questions: [],
      }) } }],
    }), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    let responseBody = "";
    const response = { statusCode: 0, setHeader: vi.fn(), end: (body: string) => { responseBody = body; } } as unknown as ApiResponse;
    await chatHandler({ method: "POST", body: {
      messages: [{ role: "user", content: "Summarize this page" }],
      pageContext: "Page title: A custom story\nVisible page content: Community research findings.",
    } } as ApiRequest, response);

    const reply = JSON.parse(responseBody);
    expect(reply).toMatchObject({ message: "A concise page summary.", mode: "reasoning", model: "mistral-small-2603" });
    expect(reply.sources.map((source: { id: string }) => source.id)).toEqual(["current-page"]);
    expect(responseBody).not.toContain("test-key");
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("https://api.mistral.ai/v1/chat/completions");
    const body = JSON.parse(String(init.body));
    expect(body.messages[0].content).toContain("Use only facts supported by the evidence below");
    expect(body.messages[0].content).toContain("Community research findings");
    expect(body.messages[1]).toEqual({ role: "user", content: "Summarize this page" });
    expect(body.response_format).toMatchObject({ type: "json_schema", json_schema: { strict: true } });
  });

  it.each([
    ["is down", async () => new Response("{}", { status: 503 })],
    ["is unreachable", async () => { throw new Error("timeout"); }],
    ["answers with nonsense", async () => new Response(JSON.stringify({ choices: [{ message: { content: "not json" } }] }), { status: 200 })],
  ])("gives the written answer when Mistral %s", async (_name, reply) => {
    vi.stubEnv("MISTRAL_API_KEY", "test-key");
    vi.stubGlobal("fetch", vi.fn(reply));
    let responseBody = "";
    const response = {
      statusCode: 0,
      setHeader: vi.fn(),
      end: (body: string) => { responseBody = body; },
    } as unknown as ApiResponse;
    await chatHandler({
      method: "POST",
      body: { messages: [{ role: "user", content: "What is Isaac working on now?" }] },
    } as ApiRequest, response);

    const payload = JSON.parse(responseBody);
    expect(response.statusCode).toBe(200);
    expect(payload.mode).toBe("fallback");
    expect(payload.model).toBe("retrieval-only");
    expect(payload.message).toContain("Summation");
  });

  it("keeps evidence-rich fallback answers specific and in third person", async () => {
    vi.stubEnv("MISTRAL_API_KEY", "");
    let responseBody = "";
    const response = {
      statusCode: 0,
      setHeader: vi.fn(),
      end: (body: string) => { responseBody = body; },
    } as unknown as ApiResponse;
    await chatHandler({
      method: "POST",
      body: { messages: [{ role: "user", content: "What evidence shows Isaac can run AI education programs?" }] },
    } as ApiRequest, response);

    const payload = JSON.parse(responseBody);
    expect(response.statusCode).toBe(200);
    expect(payload.message).toContain("Leading AI Literacy Efforts in Taiwan");
    expect(payload.message).toContain("20 educators");
    expect(payload.message).not.toMatch(/\bI\b|\bmy\b/i);
    expect(payload.sources[0].id).toBe("fulbright-focus-group-sponsored-by-openai");
  });

  it("answers from published content instead of calling the model past the daily limit", async () => {
    vi.stubEnv("MISTRAL_API_KEY", "test-key");
    vi.stubEnv("CHAT_DAILY_CALL_LIMIT", "0");
    const fetcher = vi.fn();
    vi.stubGlobal("fetch", fetcher);
    let responseBody = "";
    const response = { statusCode: 0, setHeader: vi.fn(), end: (body: string) => { responseBody = body; } } as unknown as ApiResponse;
    await chatHandler({ method: "POST", body: { messages: [{ role: "user", content: "Who is Isaac?" }] } } as ApiRequest, response);
    expect(fetcher).not.toHaveBeenCalled();
    expect(JSON.parse(responseBody)).toMatchObject({ mode: "fallback" });
  });
});
