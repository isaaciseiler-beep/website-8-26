import { sendJson, type ApiRequest, type ApiResponse } from "../server/http.js";
import { tidalSession, tidalTrack } from "../server/tidal.js";
import { musicAlbums } from "../src/lib/musicAlbums.js";

/** sendJson marks everything no-store, so a track lookup swaps that for a day at the edge. */
const cached = (response: ApiResponse) => {
  const setHeader = response.setHeader.bind(response);
  response.setHeader = (name, value) => setHeader(name, name === "Cache-Control" ? "public, max-age=3600, s-maxage=86400" : value);
  setHeader("Vary", "X-Vercel-IP-Country");
  return response;
};

/** Covers and song previews for the record stack. No query: a playback session. ?record=3: that album's cover and first track. */
export default async function handler(request: ApiRequest, response: ApiResponse) {
  if (request.method !== "GET") {
    response.setHeader("Allow", "GET");
    return sendJson(response, 405, { error: "Use GET." });
  }
  try {
    const record = new URL(request.url ?? "/", "http://localhost").searchParams.get("record");
    const session = await tidalSession();
    if (!session) return sendJson(response, 503, { error: "Previews are not set up." });
    if (record === null) return sendJson(response, 200, session);
    if (!/^\d{1,3}$/.test(record) || Number(record) >= musicAlbums.length) return sendJson(response, 400, { error: "Unknown record." });
    const header = request.headers["x-vercel-ip-country"];
    const country = typeof header === "string" && /^[A-Z]{2}$/.test(header) ? header : "US";
    const track = await tidalTrack(Number(record), country);
    if (track) {
      // Which track belongs to an album rarely changes, so the edge remembers it per country.
      sendJson(cached(response), 200, track);
      return;
    }
    return sendJson(cached(response), 404, { error: "Not on TIDAL." });
  } catch (error) {
    console.error("TIDAL preview failed", error instanceof Error ? error.message : "unknown");
    return sendJson(response, 502, { error: "TIDAL is unavailable." });
  }
}
