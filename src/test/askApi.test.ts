import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ApiRequest, ApiResponse } from "../../server/http";

const ask = async (handler: (request: ApiRequest, response: ApiResponse) => Promise<void>, url: string, method = "GET") => {
  let body = "";
  const headers = new Map<string, string>();
  const response = { statusCode: 0, setHeader: (name: string, value: string) => headers.set(name, value), end: (text: string) => { body = text; } } as unknown as ApiResponse;
  await handler({ method, url, headers: { "x-forwarded-for": "203.0.113.7" } } as unknown as ApiRequest, response);
  return { status: response.statusCode, body, headers };
};

describe("asking the site from a terminal", () => {
  let handler: typeof import("../../api/ask").default;
  beforeEach(async () => { vi.resetModules(); vi.stubEnv("MISTRAL_API_KEY", ""); handler = (await import("../../api/ask")).default; });
  afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

  it("answers in plain text with a full link", async () => {
    const { status, body, headers } = await ask(handler, "/ask?q=What%20did%20Isaac%20do%20in%20Taiwan%3F");
    expect(status).toBe(200);
    expect(headers.get("Content-Type")).toContain("text/plain");
    expect(body).toContain("Taiwan");
    expect(body).toContain("https://seiler.page/projects/fulbright-focus-group-sponsored-by-openai");
  });

  it("gives the email address, since there is no form here", async () => {
    expect((await ask(handler, "/ask?q=How+do+I+email+Isaac")).body).toBe("You can reach Isaac at isaaciseiler@gmail.com.\n");
  });

  it("turns down empty, long and non-GET questions", async () => {
    expect((await ask(handler, "/ask")).status).toBe(400);
    expect((await ask(handler, `/ask?q=${"a".repeat(301)}`)).status).toBe(400);
    expect((await ask(handler, "/ask?q=hi", "POST")).status).toBe(405);
  });

  it("stops calling the paid model past the limit", async () => {
    vi.stubEnv("MISTRAL_API_KEY", "test");
    const model = vi.fn(async () => new Response("{}", { status: 500 }));
    vi.stubGlobal("fetch", model);
    for (let i = 0; i < 5; i += 1) expect((await ask(handler, "/ask?q=Who+is+Isaac")).status).toBe(200);
    const limited = await ask(handler, "/ask?q=Who+is+Isaac");
    expect(limited.status).toBe(429);
    expect(limited.body).toContain("/site.md");
    expect(model).toHaveBeenCalledTimes(5);
  });
});
