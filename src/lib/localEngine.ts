import { type Arriving, makeProgress } from "@/lib/localProgress";
import { isPhone } from "@/lib/localPossible";

/** Two ways to run a model on the visitor's computer: the one Chrome already has, or one this page downloads. */
export type Turn = { role: "user" | "assistant"; content: string };
export interface LocalEngine { ask: (instructions: string, turns: Turn[], signal: AbortSignal) => Promise<string>; close: () => void }
/** What this computer could do. `size` is a download the visitor has to agree to first. */
export interface LocalOffer { kind: "chrome" | "webgpu"; name: string; size?: string; model?: string; /** The download is already here from an earlier visit. */ saved?: boolean }

interface Session { prompt: (text: string, options?: { signal?: AbortSignal }) => Promise<string>; destroy: () => void }
interface BuiltIn {
  availability: (options?: object) => Promise<"unavailable" | "downloadable" | "downloading" | "available">;
  create: (options?: object) => Promise<Session>;
}
const builtIn = () => (globalThis as { LanguageModel?: BuiltIn }).LanguageModel;
const ENGLISH = { expectedInputs: [{ type: "text", languages: ["en"] }], expectedOutputs: [{ type: "text", languages: ["en"] }] };

interface Gpu { requestAdapter: () => Promise<{ features: { has: (name: string) => boolean } } | null> }

/** Whether every file of the model is already in this browser, looked up where WebLLM keeps them. Asking WebLLM itself would load all of it. */
export const isSaved = async ({ model }: LocalOffer) => {
  try {
    if (!await caches.has("webllm/model") || !(await (await caches.open("webllm/wasm")).keys()).length) return false;
    const files = await caches.open("webllm/model");
    const home = `https://huggingface.co/mlc-ai/${model}/resolve/main/`;
    const list = await (await files.match(`${home}tensor-cache.json`))?.json() as { records: Array<{ dataPath: string }> } | undefined;
    if (!list?.records.length) return false;
    const here = new Set((await files.keys()).map(({ url }) => url));
    return list.records.every(({ dataPath }) => here.has(new URL(dataPath, home).href));
  } catch { return false; }
};

/** Looks without downloading anything. */
export async function findLocal(): Promise<LocalOffer | null> {
  const device = navigator as Navigator & { gpu?: Gpu; deviceMemory?: number };
  if (isPhone()) return null;
  const chrome = await builtIn()?.availability(ENGLISH).catch(() => "unavailable" as const);
  if (chrome === "available") return { kind: "chrome", name: "Gemini Nano" };
  if ((device.deviceMemory ?? 8) >= 8) {
    const adapter = await device.gpu?.requestAdapter().catch(() => null);
    if (adapter) {
      const offer: LocalOffer = { kind: "webgpu", name: "LFM2.5", size: "about 700 MB", model: `LFM2.5-1.2B-Instruct-${adapter.features.has("shader-f16") ? "q4f16_1" : "q4f32_1"}-MLC` };
      return { ...offer, saved: await isSaved(offer) };
    }
  }
  return null;
}

const openChrome = async (signal: AbortSignal): Promise<LocalEngine> => {
  const model = builtIn();
  if (!model) throw new Error("No built-in model");
  // Opening one now shows that it works before the visitor relies on it.
  (await model.create({ ...ENGLISH, signal })).destroy();
  return {
    ask: async (instructions, turns, asking) => {
      const session = await model.create({ ...ENGLISH, signal: asking, initialPrompts: [{ role: "system", content: instructions }, ...turns.slice(0, -1)] });
      try { return await session.prompt(turns[turns.length - 1].content, { signal: asking }); } finally { session.destroy(); }
    },
    close: () => undefined,
  };
};

/** The size of the model's own files, the same for both number formats. */
const WEIGHTS = 658_503_168;

const openWebGpu = async (id: string, onProgress: (done: number) => void, signal: AbortSignal): Promise<LocalEngine> => {
  const { CreateWebWorkerMLCEngine } = await import("@mlc-ai/web-llm");
  signal.throwIfAborted();
  const worker = new Worker(new URL("./localChat.worker.ts", import.meta.url), { type: "module" });
  const stopped = new Promise<never>((_, reject) => {
    signal.addEventListener("abort", () => reject(signal.reason), { once: true });
    worker.addEventListener("error", () => reject(new Error("The model could not start")), { once: true });
  });
  const progress = makeProgress(WEIGHTS, onProgress);
  // Heard first and kept from WebLLM, which throws on a message it doesn't know.
  worker.addEventListener("message", event => {
    if ((event.data as Arriving | undefined)?.kind !== "arriving") return;
    event.stopImmediatePropagation();
    progress.arrived((event.data as Arriving).bytes);
  });
  try {
    const engine = await Promise.race([stopped, CreateWebWorkerMLCEngine(worker, id, { initProgressCallback: report => progress.reported(report.progress) }, { context_window_size: 4096 })]);
    /** One question at a time: a new one waits for the last to let go. */
    let before: Promise<unknown> = Promise.resolve();
    return {
      ask: (instructions, turns, asking) => {
        const stop = () => { void engine.interruptGenerate(); };
        const run = async () => {
          asking.throwIfAborted();
          asking.addEventListener("abort", stop, { once: true });
          try {
            // Its maker's own settings. They keep it close to the notes.
            const reply = await engine.chat.completions.create({ messages: [{ role: "system", content: instructions }, ...turns], temperature: 0.1, repetition_penalty: 1.05, max_tokens: 220 });
            asking.throwIfAborted();
            return reply.choices[0]?.message.content ?? "";
          } finally { asking.removeEventListener("abort", stop); }
        };
        const answer = before.then(run, run);
        before = answer.catch(() => undefined);
        return answer;
      },
      close: () => worker.terminate(),
    };
  } catch (error) { worker.terminate(); throw error; }
};

export const openLocal = (offer: LocalOffer, onProgress: (done: number) => void, signal: AbortSignal) =>
  offer.kind === "chrome" ? openChrome(signal) : openWebGpu(offer.model!, onProgress, signal);
