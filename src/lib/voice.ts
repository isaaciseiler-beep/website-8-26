/** Records one spoken question and returns it as text. The audio is never stored: it stays in this tab, so the visitor can play it back. */

const RATE = 16_000;
const MAX_SECONDS = 30;
/** Quiet for this long after speaking ends the recording. */
const PAUSE_MS = 1600;
/** No speech at all for this long gives up. */
const PATIENCE_MS = 7000;

export type VoiceProblem = "denied" | "no-mic" | "quiet" | "in-use" | "busy" | "unavailable";
export class VoiceError extends Error {
  constructor(readonly problem: VoiceProblem) { super(problem); }
}

export const voiceSupported = () => typeof window !== "undefined" && window.isSecureContext
  && Boolean(navigator.mediaDevices?.getUserMedia) && "MediaRecorder" in window && "AudioContext" in window && "OfflineAudioContext" in window;

/** Decides when someone has started, paused, or never spoke. The room's own noise sets the bar. */
export function createPauseDetector() {
  let floor = Infinity, spoke = 0, lastVoice = 0;
  return (level: number, at: number): "listen" | "stop" | "quiet" => {
    floor = Math.min(floor, Math.max(level, 0.001));
    const voice = level > Math.max(0.012, Math.min(0.05, floor * 3));
    if (voice) { spoke += 1; lastVoice = at; }
    // Two loud moments make speech; one is a click or a bump.
    if (spoke < 2) return at > PATIENCE_MS ? "quiet" : "listen";
    return at - lastVoice > PAUSE_MS || at > MAX_SECONDS * 1000 ? "stop" : "listen";
  };
}

/** 16-bit, one-channel WAV: the one format every browser can make and every transcriber can read. */
export function toWav(samples: Float32Array) {
  const count = Math.min(samples.length, RATE * MAX_SECONDS);
  const view = new DataView(new ArrayBuffer(44 + count * 2));
  const text = (at: number, value: string) => { for (let i = 0; i < value.length; i++) view.setUint8(at + i, value.charCodeAt(i)); };
  text(0, "RIFF"); view.setUint32(4, 36 + count * 2, true); text(8, "WAVEfmt ");
  view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true);
  view.setUint32(24, RATE, true); view.setUint32(28, RATE * 2, true); view.setUint16(32, 2, true); view.setUint16(34, 16, true);
  text(36, "data"); view.setUint32(40, count * 2, true);
  for (let i = 0; i < count; i++) view.setInt16(44 + i * 2, Math.max(-1, Math.min(1, samples[i])) * 32767, true);
  return view.buffer;
}

/** A recording to play back. It stays in this tab's memory and goes when the tab does. */
export interface Sound { url: string; seconds: number; peaks: number[] }

/** How loud each slice is, next to the loudest one. */
export function soundPeaks(samples: Float32Array, count = 30) {
  const slice = Math.max(1, Math.floor(samples.length / count));
  const levels = Array.from({ length: count }, (_, index) => {
    const part = samples.subarray(index * slice, (index + 1) * slice);
    return Math.sqrt(part.reduce((sum, value) => sum + value * value, 0) / (part.length || 1));
  });
  const loudest = Math.max(...levels, 0.001);
  return levels.map(level => Math.round(level / loudest * 100) / 100);
}

interface Listening {
  /** Ends the recording and writes it out. */
  stop: () => void;
  /** Ends it and throws it away. */
  cancel: () => void;
  text: Promise<string>;
  /** The recording behind the words, once they have arrived. */
  sound?: () => Sound | null;
}

interface ListenOptions {
  onStart?: () => void;
  /** About thirty times a second: how loud, then how much of it is low, middle and high. All 0 to 1. */
  onLevel?: (level: number, tone: [low: number, middle: number, high: number]) => void;
  /** Recording is over and the words are on their way. */
  onWriting?: () => void;
}

/** Call this from a tap: Safari only starts audio then. */
export function listen({ onStart, onLevel, onWriting }: ListenOptions = {}): Listening {
  const abort = new AbortController();
  let finish = () => { abort.abort(); };
  const context = new AudioContext();
  let kept: { samples: Float32Array; wav: ArrayBuffer; seconds: number } | null = null;

  const record = async () => {
    void context.resume();
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
    } catch (error) {
      const name = error instanceof DOMException ? error.name : "";
      throw new VoiceError(name === "NotFoundError" ? "no-mic" : name === "NotReadableError" ? "in-use" : "denied");
    }
    let timer = 0;
    try {
      abort.signal.throwIfAborted();
      const recorder = new MediaRecorder(stream);
      const parts: Blob[] = [];
      recorder.ondataavailable = event => { if (event.data.size) parts.push(event.data); };
      const analyser = context.createAnalyser();
      analyser.fftSize = 2048;
      context.createMediaStreamSource(stream).connect(analyser);
      const wave = new Float32Array(analyser.fftSize);
      const pitches = new Uint8Array(analyser.frequencyBinCount);
      // The three parts of a voice: its hum, its vowels, and its consonants.
      const band = (from: number, to: number) => {
        const width = context.sampleRate / analyser.fftSize;
        const part = pitches.subarray(Math.floor(from / width), Math.ceil(to / width));
        return part.reduce((sum, value) => sum + value, 0) / (part.length || 1) / 255;
      };
      const decide = createPauseDetector();
      const started = performance.now();
      let heard = true;
      await new Promise<void>((resolve, reject) => {
        const end = () => { if (recorder.state !== "inactive") recorder.stop(); };
        finish = end;
        recorder.onstop = () => resolve();
        recorder.onerror = () => reject(new VoiceError("unavailable"));
        abort.signal.addEventListener("abort", end);
        // The microphone was unplugged, or the phone took it for a call.
        stream.getAudioTracks()[0]?.addEventListener("ended", end);
        recorder.start();
        onStart?.();
        timer = window.setInterval(() => {
          analyser.getFloatTimeDomainData(wave);
          const level = Math.sqrt(wave.reduce((sum, value) => sum + value * value, 0) / wave.length);
          analyser.getByteFrequencyData(pitches);
          onLevel?.(Math.min(1, level * 8), [band(80, 400), band(400, 1600), band(1600, 5000)]);
          const next = decide(level, performance.now() - started);
          if (next === "quiet") heard = false;
          if (next !== "listen") end();
        }, 33);
      });
      abort.signal.throwIfAborted();
      if (!heard || !parts.length) throw new VoiceError("quiet");
      onWriting?.();
      stream.getTracks().forEach(track => track.stop());
      const recording = await new Blob(parts, { type: recorder.mimeType }).arrayBuffer();
      // Decoding into a 16 kHz context resamples on the way.
      const audio = await new OfflineAudioContext(1, 1, RATE).decodeAudioData(recording);
      if (audio.duration < 0.4) throw new VoiceError("quiet");
      const samples = audio.getChannelData(0);
      const wav = toWav(samples);
      kept = { samples, wav, seconds: Math.min(audio.duration, MAX_SECONDS) };
      return wav;
    } finally {
      window.clearInterval(timer);
      stream.getTracks().forEach(track => track.stop());
    }
  };

  const text = (async () => {
    try {
      const body = await record();
      const response = await fetch("/api/transcribe", { method: "POST", headers: { "Content-Type": "application/octet-stream" }, body, signal: abort.signal });
      if (!response.ok) throw new VoiceError(response.status === 429 ? "busy" : "unavailable");
      const written = ((await response.json()) as { text?: string }).text?.trim();
      if (!written) throw new VoiceError("quiet");
      return written;
    } catch (error) {
      if (abort.signal.aborted || error instanceof VoiceError) throw error;
      throw new VoiceError("unavailable");
    } finally {
      void context.close().catch(() => {});
    }
  })();

  return { stop: () => finish(), cancel: () => abort.abort(), text, sound: () => kept && { url: URL.createObjectURL(new Blob([kept.wav], { type: "audio/wav" })), seconds: kept.seconds, peaks: soundPeaks(kept.samples) } };
}
