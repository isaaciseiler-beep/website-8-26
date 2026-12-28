import { signalLoss } from "@/lib/radioTuner";

type TidalPlayer = typeof import("@tidal-music/player");
type Session = { token: string; clientId: string; expires: number };
export type StationTrack = { trackId: string; url: string };

const STATIC_LEVEL = 0.07;
// setVolumeLevel takes 0 to 1, although the package's own comment says 0 to 100.

async function getJson<T>(url: string): Promise<T | null> {
  const response = await fetch(url);
  return response.ok ? await response.json() as T : null;
}

/** Static between stations, a TIDAL preview on them. Nothing loads until the visitor asks for sound. */
export function createRadioSound(onTrack: (station: number, track: StationTrack | null) => void) {
  let context: AudioContext | null = null;
  let gain: GainNode | null = null;
  let player: TidalPlayer | null = null;
  let loading: Promise<TidalPlayer | null> | null = null;
  let session: Session | null = null;
  let on = false;
  let request = 0;
  let playing = -1;
  let loss = 0;
  const tracks = new Map<number, StationTrack | null>();

  const startStatic = () => {
    if (!context) {
      context = new AudioContext();
      const buffer = context.createBuffer(1, context.sampleRate * 2, context.sampleRate);
      const samples = buffer.getChannelData(0);
      for (let index = 0; index < samples.length; index++) samples[index] = Math.random() * 2 - 1;
      const source = context.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      const band = context.createBiquadFilter();
      band.type = "bandpass";
      band.frequency.value = 2200;
      band.Q.value = 0.5;
      gain = context.createGain();
      gain.gain.value = 0;
      source.connect(band).connect(gain).connect(context.destination);
      source.start();
    }
    void context.resume();
  };

  const loadSession = async () => {
    if (!session || session.expires < Date.now() + 60_000) session = await getJson<Session>("/api/tidal");
    return session;
  };

  // The player is large, so it is fetched only after someone turns the sound on.
  const loadPlayer = () => loading ??= (async () => {
    if (!await loadSession()) return null;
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
    player = tidal;
    return tidal;
  })().catch(() => null).then(tidal => { if (!tidal) loading = null; return tidal; });

  const stopTrack = () => {
    request++;
    playing = -1;
    player?.pause();
  };

  return {
    get on() { return on; },
    /** Call from the visitor's click, so the browser allows audio. */
    toggle() {
      on = !on;
      if (on) startStatic();
      else {
        stopTrack();
        gain?.gain.setTargetAtTime(0, context!.currentTime, 0.03);
      }
      return on;
    },
    /** Follows the dial: static swells between stations as the song drops away. */
    tune(position: number) {
      loss = signalLoss(position);
      if (!on) return;
      if (gain && context) gain.gain.setTargetAtTime(loss * STATIC_LEVEL, context.currentTime, 0.03);
      if (playing >= 0) {
        if (playing !== Math.round(position)) stopTrack();
        else player?.setVolumeLevel(1 - loss);
      }
    },
    async play(station: number) {
      if (!on || playing === station) return;
      stopTrack();
      const current = request;
      playing = station;
      try {
        const tidal = await loadPlayer();
        if (!tidal || current !== request) return;
        if (!tracks.has(station)) {
          const response = await fetch(`/api/tidal?station=${station}`);
          // A missing album stays quiet. A failed request can be tried again.
          if (response.ok) tracks.set(station, await response.json() as StationTrack);
          else if (response.status === 404) tracks.set(station, null);
        }
        const track = tracks.get(station) ?? null;
        if (!track || current !== request) return;
        await tidal.load({ productId: track.trackId, productType: "track", sourceId: "radio", sourceType: "radio" });
        if (current !== request) return;
        tidal.setVolumeLevel(1 - loss);
        await tidal.play();
        if (current === request) onTrack(station, track);
        else if (playing < 0) tidal.pause();
      } catch {
        // The cover and the Spotify link still work without a preview.
        if (current === request) playing = -1;
      }
    },
    stop: stopTrack,
    dispose() {
      on = false;
      stopTrack();
      void player?.reset();
      void context?.close();
      context = null;
      gain = null;
    },
  };
}
