import { sendJson, type ApiRequest, type ApiResponse } from "../server/http.js";
import { tidalSession, tidalTrack } from "../server/tidal.js";
import { musicAlbums } from "../src/lib/musicAlbums.js";

/** Radio previews on /photos/music. No query: a playback session. ?station=3: that album's first track. */
export default async function handler(request: ApiRequest, response: ApiResponse) {
  if (request.method !== "GET") {
    response.setHeader("Allow", "GET");
    return sendJson(response, 405, { error: "Use GET." });
  }
  try {
    const station = new URL(request.url ?? "/", "http://localhost").searchParams.get("station");
    const session = await tidalSession();
    if (!session) return sendJson(response, 503, { error: "Previews are not set up." });
    if (station === null) return sendJson(response, 200, session);
    if (!/^\d{1,3}$/.test(station) || Number(station) >= musicAlbums.length) return sendJson(response, 400, { error: "Unknown station." });
    const header = request.headers["x-vercel-ip-country"];
    const country = typeof header === "string" && /^[A-Z]{2}$/.test(header) ? header : "US";
    const track = await tidalTrack(Number(station), country);
    return track ? sendJson(response, 200, track) : sendJson(response, 404, { error: "No preview for this album." });
  } catch (error) {
    console.error("TIDAL preview failed", error instanceof Error ? error.message : "unknown");
    return sendJson(response, 502, { error: "TIDAL is unavailable." });
  }
}
