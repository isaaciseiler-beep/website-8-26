import { fromThisSite, sendJson, type ApiRequest, type ApiResponse } from "../server/http.js";
import { takeAiCall } from "../server/ai-budget.js";
import { visitorLimit } from "../server/visitor-limit.js";

// https://docs.mistral.ai/studio/audio/speech-to-text/transcribe-files
const MISTRAL_URL = "https://api.mistral.ai/v1/audio/transcriptions";
const DEFAULT_MODEL = "voxtral-mini-transcribe-3";
const TIMEOUT_MS = 15_000;
// The page always sends 16 kHz, 16-bit, one-channel WAV, so size is length: 32,000 bytes a second.
const HEADER_BYTES = 44;
const MAX_BYTES = HEADER_BYTES + 32_000 * 31;
const MIN_BYTES = HEADER_BYTES + 32_000 * 0.3;
// Names a general model tends to misspell.
const VOCABULARY = ["Isaac Seiler", "Isaac", "Summation", "Fulbright", "WashU", "Taiwan", "OpenAI"];

const allowCall = visitorLimit({ perMinute: 8, perDay: 200, dailySetting: "TRANSCRIBE_DAILY_CALL_LIMIT" });

/** The recording, or null once it runs past the limit. It is held in memory for this one request and never saved. */
const readRecording = async (request: ApiRequest) => {
  if (Number(request.headers["content-length"]) > MAX_BYTES) return null;
  if (Buffer.isBuffer(request.body)) return request.body.length > MAX_BYTES ? null : request.body;
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of request) {
    size += chunk.length;
    if (size > MAX_BYTES) return null;
    chunks.push(Buffer.from(chunk));
  }
  return Buffer.concat(chunks);
};

const isRecording = (audio: Buffer) => audio.length >= MIN_BYTES
  && audio.toString("latin1", 0, 4) === "RIFF" && audio.toString("latin1", 8, 16) === "WAVEfmt "
  && audio.readUInt16LE(20) === 1 && audio.readUInt16LE(22) === 1 && audio.readUInt32LE(24) === 16_000 && audio.readUInt16LE(34) === 16;

/** Turns a short spoken question into text for the visitor to check. */
export default async function handler(request: ApiRequest, response: ApiResponse) {
  if (request.method !== "POST") {
    response.setHeader("Allow", "POST");
    return sendJson(response, 405, { error: "Use POST." });
  }
  if (!fromThisSite(request)) return sendJson(response, 403, { error: "Not allowed." });
  const apiKey = process.env.MISTRAL_API_KEY?.trim();
  if (!apiKey) return sendJson(response, 503, { error: "Voice is not set up." });
  try {
    const audio = await readRecording(request);
    if (!audio) return sendJson(response, 413, { error: "That recording is too long." });
    if (!isRecording(audio)) return sendJson(response, 400, { error: "That recording can't be read." });
    if (!allowCall(request)) return sendJson(response, 429, { error: "Too many recordings. Try again shortly." });
    if (!await takeAiCall()) return sendJson(response, 429, { error: "Voice is resting until tomorrow. Typing still works." });

    const form = new FormData();
    form.append("model", process.env.MISTRAL_TRANSCRIBE_MODEL?.trim() || DEFAULT_MODEL);
    form.append("file", new Blob([new Uint8Array(audio)], { type: "audio/wav" }), "question.wav");
    for (const word of VOCABULARY) form.append("context_bias", word);
    const result = await fetch(MISTRAL_URL, { method: "POST", headers: { Authorization: `Bearer ${apiKey}` }, body: form, signal: AbortSignal.timeout(TIMEOUT_MS) });
    if (!result.ok) throw new Error(`Mistral returned ${result.status}`);
    const { text } = await result.json() as { text?: unknown };
    return sendJson(response, 200, { text: typeof text === "string" ? text.replace(/\s+/g, " ").trim().slice(0, 500) : "" });
  } catch (error) {
    // Never the words themselves.
    console.error("Transcription failed", error instanceof Error ? error.message : "unknown");
    return sendJson(response, 502, { error: "Voice is unavailable." });
  }
}
