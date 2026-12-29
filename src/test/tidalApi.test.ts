import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import handler from "../../api/tidal";
import { pickCover, rankAlbums, resetTidalCache } from "../../server/tidal";
import { musicAlbums } from "@/lib/musicAlbums";
import type { ApiRequest, ApiResponse } from "../../server/http";

const call = async (url: string, headers: Record<string, string> = {}, method = "GET") => {
  const result = { statusCode: 0, body: {} as Record<string, unknown> };
  const response = { setHeader: vi.fn(), end: (text: string) => { result.body = JSON.parse(text); }, set statusCode(code: number) { result.statusCode = code; } };
  await handler({ url, method, headers } as unknown as ApiRequest, response as unknown as ApiResponse);
  return result;
};
const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });

function catalog(artist: string, title = musicAlbums[0].album) {
  return vi.fn(async (input: string | URL | Request) => {
    const url = String(input);
    if (url.includes("oauth2")) return reply({ access_token: "app-token", expires_in: 86400 });
    if (url.includes("/searchResults")) return reply({ included: [{ id: "77", type: "albums", attributes: { title } }] });
    return reply({ data: { id: "77", type: "albums", relationships: { items: { data: [{ id: "501", type: "tracks" }, { id: "502", type: "tracks" }] }, coverArt: { data: [{ id: "a1", type: "artworks" }] } } }, included: [{ id: "a1", type: "artworks", attributes: { files: [{ href: "https://resources.tidal.com/1280.jpg", meta: { width: 1280 } }, { href: "https://resources.tidal.com/640.jpg", meta: { width: 640 } }, { href: "https://resources.tidal.com/80.jpg", meta: { width: 80 } }] } }, { id: "9", type: "artists", attributes: { name: artist } }] });
  });
}

describe("TIDAL previews", () => {
  beforeEach(() => { resetTidalCache(); vi.stubEnv("TIDAL_CLIENT_ID", "id"); vi.stubEnv("TIDAL_CLIENT_SECRET", "shh-secret"); vi.spyOn(console, "error").mockImplementation(() => {}); });
  afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

  it("stays off, without calling TIDAL, until keys are set", async () => {
    vi.stubEnv("TIDAL_CLIENT_SECRET", "");
    const fetcher = catalog("Kelela");
    vi.stubGlobal("fetch", fetcher);
    expect((await call("/api/tidal")).statusCode).toBe(503);
    expect(fetcher).not.toHaveBeenCalled();
  });
  it("gives the browser a session but never the secret, and signs in once", async () => {
    const fetcher = catalog("Kelela");
    vi.stubGlobal("fetch", fetcher);
    const first = await call("/api/tidal");
    await call("/api/tidal");
    expect(first.body).toMatchObject({ token: "app-token", clientId: "id" });
    expect(JSON.stringify(first.body)).not.toContain("shh-secret");
    expect(fetcher).toHaveBeenCalledTimes(1);
  });
  it("finds the album's first track in the visitor's country and remembers it", async () => {
    const fetcher = catalog(musicAlbums[0].artist);
    vi.stubGlobal("fetch", fetcher);
    const result = await call("/api/tidal?record=0", { "x-vercel-ip-country": "TW" });
    expect(result.body).toEqual({ trackId: "501", url: "https://tidal.com/album/77", cover: "https://resources.tidal.com/640.jpg" });
    expect(String(fetcher.mock.calls[1][0])).toContain("countryCode=TW");
    await call("/api/tidal?record=0", { "x-vercel-ip-country": "TW" });
    expect(fetcher).toHaveBeenCalledTimes(3);
  });
  it("never plays a namesake by a different artist", async () => {
    vi.stubGlobal("fetch", catalog("Someone Else"));
    expect((await call("/api/tidal?record=0")).statusCode).toBe(404);
  });
  it("rejects unknown records and hides upstream failures", async () => {
    vi.stubGlobal("fetch", catalog("Kelela"));
    expect((await call("/api/tidal?record=999")).statusCode).toBe(400);
    expect((await call("/api/tidal", {}, "POST")).statusCode).toBe(405);
    resetTidalCache();
    vi.stubGlobal("fetch", vi.fn(async () => reply({}, 500)));
    expect((await call("/api/tidal")).statusCode).toBe(502);
  });
  it("takes the largest cover when none is big enough, and only over https", () => {
    expect(pickCover([{ href: "https://a/80", meta: { width: 80 } }, { href: "https://a/320", meta: { width: 320 } }, { href: "http://a/640", meta: { width: 640 } }])).toBe("https://a/320");
    expect(pickCover([])).toBeUndefined();
  });
  it("prefers the exact title over a longer edition", () => {
    const albums = [{ id: "1", type: "albums", attributes: { title: "MUTT (Deluxe)" } }, { id: "2", type: "albums", attributes: { title: "Mutt" } }, { id: "3", type: "albums", attributes: { title: "Other" } }];
    expect(rankAlbums(albums, { album: "MUTT" }).map(item => item.id)).toEqual(["2", "1"]);
  });
});
