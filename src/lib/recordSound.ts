type TidalPlayer = typeof import("@tidal-music/player");
type Session = { token: string; clientId: string; expires: number };
type RecordTrack = { trackId: string; url: string; cover?: string };
export type SoundState = {
  /** TIDAL is set up, so there is something to offer. */
  ready: boolean;
  /** The record this state is about, by its place in `musicAlbums`. */
  record: number;
  status: "idle" | "loading" | "playing" | "missing";
  /** The album's own page on TIDAL. */
  url?: string;
};

const PREVIEW_SECONDS = 30;

async function getJson<T>(url: string): Promise<T | null> {
  try {
    const response = await fetch(url);
    return response.ok ? await response.json() as T : null;
  } catch { return null; }
}

/**
 * Plays TIDAL's preview of the record in front, one at a time, through TIDAL's own player.
 * It never mixes, fades or changes the audio. Pausing keeps the stack quiet until someone presses play.
 */
export function createRecordSound(onChange: (state: SoundState) => void) {
  let state: SoundState = { ready: false, record: 0, status: "idle" };
  let player: TidalPlayer | null = null;
  let loading: Promise<TidalPlayer | null> | null = null;
  let session: Session | null = null;
  let quiet = false;
  /** Paused partway, so pressing play carries on. */
  let held: number | null = null;
  let request = 0;
  const tracks = new Map<number, RecordTrack | null>();
  const lookups = new Map<number, Promise<RecordTrack | null>>();
  const set = (next: Partial<SoundState>) => { state = { ...state, ...next }; onChange(state); };

  const loadSession = async () => {
    if (!session || session.expires < Date.now() + 60_000) session = await getJson<Session>("/api/tidal");
    return session;
  };
  const ended = () => { held = null; if (state.status === "playing") set({ status: "idle" }); };

  // The player is large, so it is fetched only once someone moves the stack or presses play.
  const loadPlayer = () => loading ??= (async () => {
    const tidal = await import("@tidal-music/player");
    tidal.setCredentialsProvider({
      bus: () => {},
      getCredentials: async () => {
        const current = await loadSession();
        if (!current) throw new Error("TIDAL is unavailable");
        return { clientId: current.clientId, token: current.token, expires: current.expires, requestedScopes: [], grantedScopes: [] };
      },
    });
    // Visitors are anonymous, so there is no listening history to report.
    tidal.setEventSender({ sendEvent: () => {} } as unknown as Parameters<TidalPlayer["setEventSender"]>[0]);
    tidal.events.addEventListener("ended", ended);
    player = tidal;
    return tidal;
  })().catch(() => null).then(tidal => { if (!tidal) loading = null; return tidal; });

  const findTrack = async (record: number) => {
    if (tracks.has(record)) return tracks.get(record)!;
    if (!lookups.has(record)) lookups.set(record, (async () => {
      const response = await fetch(`/api/tidal?record=${record}`);
      // A failed request can be tried again. A missing album stays missing.
      if (response.ok) tracks.set(record, await response.json() as RecordTrack);
      else if (response.status === 404) tracks.set(record, null);
      else throw new Error("TIDAL is unavailable");
      return tracks.get(record) ?? null;
    })().finally(() => lookups.delete(record)));
    return lookups.get(record)!;
  };

  const play = async (record: number) => {
    const current = ++request;
    if (held === record && player) {
      held = null;
      try { await player.play(); if (current !== request) return player.pause(); return set({ record, status: "playing" }); } catch { /* It starts over below. */ }
      if (current !== request) return;
    }
    held = null;
    player?.pause();
    set({ record, status: "loading", url: tracks.get(record)?.url });
    try {
      const track = await findTrack(record);
      if (current !== request) return;
      if (!track) return set({ status: "missing" });
      set({ url: track.url });
      const tidal = await loadPlayer();
      if (current !== request) return;
      if (!tidal) return set({ status: "idle" });
      await tidal.load({ productId: track.trackId, productType: "track", sourceId: "records", sourceType: "records" });
      if (current !== request) return;
      await tidal.play();
      if (current !== request) return tidal.pause();
      set({ status: "playing" });
    } catch {
      // The browser may refuse sound before a click. The play button still works.
      if (current === request) set({ status: "idle" });
    }
  };
  const stop = (hold = false) => {
    request++;
    held = hold && state.status === "playing" ? state.record : null;
    player?.pause();
    if (state.status === "playing" || state.status === "loading") set({ status: "idle" });
  };

  return {
    /** Asks once whether TIDAL is set up. Call when the stack comes into view. */
    async prepare() { if (!state.ready && await loadSession()) set({ ready: true }); return state.ready; },
    /** TIDAL's own cover, or null when it has none. */
    async cover(record: number) { return (await findTrack(record))?.cover ?? null; },
    /** Someone brought a record to the front. */
    land(record: number) {
      if (!state.ready) return;
      if (quiet) return set({ record, status: "idle", url: tracks.get(record)?.url });
      if (record !== state.record || state.status === "idle") void play(record);
    },
    /** The last record is on its way out, so its song stops first. */
    leave(record: number) { if (record !== state.record) stop(); },
    /** The button. */
    toggle(record: number) {
      if (state.status === "playing" || state.status === "loading") { quiet = true; stop(true); }
      else { quiet = false; void play(record); }
    },
    /** How far through the preview it is, from 0 to 1. Previews are never longer than 30 seconds. */
    progress(record: number) {
      if (!player || record !== state.record || state.status !== "playing" && held !== record) return 0;
      const length = Math.min(player.getPlaybackContext()?.actualDuration || PREVIEW_SECONDS, PREVIEW_SECONDS);
      return Math.max(0, Math.min(1, player.getAssetPosition() / length));
    },
    stop: () => stop(),
    dispose() {
      stop();
      player?.events.removeEventListener("ended", ended);
      void player?.reset();
    },
  };
}
