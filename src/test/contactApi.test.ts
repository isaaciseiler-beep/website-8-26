import { afterEach, expect, it, vi } from "vitest";
import contactHandler from "../../api/contact";
import type { ApiRequest, ApiResponse } from "../../server/http";

afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

let visitor = 0;
const note = { id: "0b9f8a1e-4c1d-4a53-9a55-1f2e3d4c5b6a", name: "Dana\r\nBcc: x@y.zz", email: "dana@example.com", message: "Hello.\nCan we talk?", website: "", took: 9000 };
const post = async (body: object, headers: Record<string, string> = {}) => {
  let text = "";
  const response = { statusCode: 0, setHeader: vi.fn(), end: (value: string) => { text = value; } } as unknown as ApiResponse;
  await contactHandler({ method: "POST", headers: { origin: "https://seiler.page", host: "seiler.page", "x-forwarded-for": `10.0.0.${visitor += 1}`, ...headers }, body } as unknown as ApiRequest, response);
  return { status: response.statusCode, body: JSON.parse(text) };
};

it("sends the note to Isaac, with replies going to the visitor", async () => {
  vi.stubEnv("RESEND_API_KEY", "key");
  const fetcher = vi.fn(async () => new Response(JSON.stringify({ id: "1" })));
  vi.stubGlobal("fetch", fetcher);
  expect(await post(note)).toEqual({ status: 200, body: { sent: true } });
  const [url, options] = fetcher.mock.calls[0] as unknown as [string, { body: string; headers: Record<string, string> }];
  expect(url).toBe("https://api.resend.com/emails");
  expect(JSON.parse(options.body)).toMatchObject({ to: ["isaaciseiler@gmail.com"], reply_to: "dana@example.com", subject: "Dana Bcc: x@y.zz wrote to you on seiler.page" });
  expect(options.headers["Idempotency-Key"]).toBe(note.id);
});

it("says up front whether notes can be sent, and nothing more", async () => {
  const ready = async () => {
    let text = "";
    await contactHandler({ method: "GET", headers: {} } as unknown as ApiRequest, { setHeader: vi.fn(), end: (value: string) => { text = value; } } as unknown as ApiResponse);
    return JSON.parse(text);
  };
  vi.stubEnv("RESEND_API_KEY", "");
  expect(await ready()).toEqual({ ready: false });
  vi.stubEnv("RESEND_API_KEY", "key");
  expect(await ready()).toEqual({ ready: true });
});

it("never says sent when it wasn't", async () => {
  expect((await post(note)).status).toBe(503);
  vi.stubEnv("RESEND_API_KEY", "key");
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.stubGlobal("fetch", vi.fn(async () => new Response("{}", { status: 403 })));
  const failed = await post(note);
  expect(failed.status).toBe(502);
  expect(failed.body.sent).toBeUndefined();
});

it("turns away scripts, other sites, and bad addresses before any mail is sent", async () => {
  vi.stubEnv("RESEND_API_KEY", "key");
  const fetcher = vi.fn();
  vi.stubGlobal("fetch", fetcher);
  for (const bad of [{ website: "x" }, { took: 300 }, { took: undefined }, { email: "dana" }, { email: "a@b.co,c@d.co" }, { message: " " }, { name: "" }]) expect((await post({ ...note, ...bad })).status).toBe(400);
  expect((await post(note, { origin: "https://elsewhere.com" })).status).toBe(403);
  expect(fetcher).not.toHaveBeenCalled();
});
