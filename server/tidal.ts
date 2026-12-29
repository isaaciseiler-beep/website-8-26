import { musicAlbums, type MusicAlbum } from "../src/lib/musicAlbums.js";

const AUTH_URL = "https://auth.tidal.com/v1/oauth2/token";
const API_URL = "https://openapi.tidal.com/v2";
const TIMEOUT_MS = 6000;

type Resource = {
  id: string;
  type: string;
  attributes?: { title?: string; name?: string; files?: { href: string; meta?: { width?: number } }[] };
  relationships?: Record<string, { data?: { id: string; type: string }[] }>;
};
type Document = { data?: Resource | Resource[]; included?: Resource[] };
export type TidalSession = { token: string; clientId: string; expires: number };

let session: TidalSession | null = null;
let pending: Promise<TidalSession | null> | null = null;
export type TidalRecord = { trackId: string; url: string; cover?: string };
const tracks = new Map<string, TidalRecord | null>();

export const resetTidalCache = () => { session = null; pending = null; tracks.clear(); };

const plain = (text = "") => text.normalize("NFKD").toLowerCase().replace(/[\u0300-\u036f]/g, "").replace(/[^\p{L}\p{N}]/gu, "");

/** An app-only token. It can read the catalog and play previews, and is tied to no one's account. */
export async function tidalSession(): Promise<TidalSession | null> {
  const clientId = process.env.TIDAL_CLIENT_ID?.trim();
  const secret = process.env.TIDAL_CLIENT_SECRET?.trim();
  if (!clientId || !secret) return null;
  if (session && session.expires > Date.now() + 300_000) return session;
  pending ??= (async () => {
    const response = await fetch(AUTH_URL, {
      method: "POST",
      headers: {
        Authorization: `Basic ${Buffer.from(`${clientId}:${secret}`).toString("base64")}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: "grant_type=client_credentials",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!response.ok) throw new Error(`TIDAL sign-in returned ${response.status}`);
    const body = await response.json() as { access_token: string; expires_in: number };
    session = { token: body.access_token, clientId, expires: Date.now() + body.expires_in * 1000 };
    return session;
  })().finally(() => { pending = null; });
  return pending;
}

async function read(path: string, params: [string, string][], token: string): Promise<Document> {
  const response = await fetch(`${API_URL}${path}?${new URLSearchParams(params)}`, {
    headers: { Authorization: `Bearer ${token}`, Accept: "application/vnd.api+json" },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (response.status === 404) return {};
  if (!response.ok) throw new Error(`TIDAL returned ${response.status}`);
  return await response.json() as Document;
}

/** Exact titles first, then longer editions of the same title. */
export function rankAlbums(found: Resource[], wanted: Pick<MusicAlbum, "album">) {
  const title = plain(wanted.album);
  const exact = found.filter(item => plain(item.attributes?.title) === title);
  const editions = found.filter(item => !exact.includes(item) && title.length > 3 && plain(item.attributes?.title).startsWith(title));
  return [...exact, ...editions].slice(0, 3);
}

/** The smallest square cover that stays sharp on the front sleeve, exactly as TIDAL serves it. */
export function pickCover(files: { href: string; meta?: { width?: number } }[] = []) {
  const sizes = files.filter(file => file.href?.startsWith("https://")).sort((a, b) => (a.meta?.width ?? 0) - (b.meta?.width ?? 0));
  return (sizes.find(file => (file.meta?.width ?? 0) >= 640) ?? sizes.at(-1))?.href;
}

/** The cover and first track of the matching album, or null. The artist has to match, so a namesake never plays. */
export async function tidalTrack(record: number, country: string) {
  const wanted = musicAlbums[record];
  const key = `${record}:${country}`;
  if (tracks.has(key)) return tracks.get(key)!;
  const current = await tidalSession();
  if (!current) return null;
  const artists = wanted.artist.split(",").map(plain);
  const search = await read("/searchResults", [
    ["filter[query]", `${wanted.artist.split(",")[0]} ${wanted.album}`], ["countryCode", country], ["include", "albums"],
  ], current.token);
  let match: TidalRecord | null = null;
  for (const candidate of rankAlbums((search.included ?? []).filter(item => item.type === "albums"), wanted)) {
    const album = await read(`/albums/${encodeURIComponent(candidate.id)}`, [["countryCode", country], ["include", "artists"], ["include", "items"], ["include", "coverArt"]], current.token);
    const byArtist = (album.included ?? []).some(item => item.type === "artists" && artists.includes(plain(item.attributes?.name)));
    const data = Array.isArray(album.data) ? album.data[0] : album.data;
    const track = data?.relationships?.items?.data?.find(item => item.type === "tracks");
    if (byArtist && track) {
      const art = data?.relationships?.coverArt?.data?.[0]?.id;
      const cover = pickCover((album.included ?? []).find(item => item.type === "artworks" && item.id === art)?.attributes?.files);
      match = { trackId: track.id, url: `https://tidal.com/album/${candidate.id}`, ...(cover && { cover }) };
      break;
    }
  }
  if (tracks.size > 2000) tracks.clear();
  tracks.set(key, match);
  return match;
}
