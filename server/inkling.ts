import { TAPBACKS } from "./chat-manner.js";

/** Inkling, from Thinking Machines, through its own OpenAI-style API. https://tinker-docs.thinkingmachines.ai/tinker/serving/quickstart/ */
const INKLING_URL = "https://serving.thinkingmachines.dev/prod/oai/api/v1/chat/completions";
const DEFAULT_MODEL = "thinkingmachines/Inkling-2-Mini:peft:262144:serving";
/** Past this, the next model gets its turn. */
const TIMEOUT_MS = 12_000;

export const inklingModel = () => process.env.INKLING_MODEL?.trim() || DEFAULT_MODEL;

/** This API ignores a JSON schema, so the reply comes as plain words with two optional notes under it. */
const FORMAT = `

How to send your answer: this replaces anything above about returning evidence_ids, reaction, or suggested_questions as fields.
Write only the reply itself, in plain text. Then, only when they apply, add either of these on their own lines at the very end:
SOURCES: the evidence ids you used, separated by commas
REACTION: one of ${TAPBACKS.join(", ")}`;

const NOTE = /^\s*\**(SOURCES?|REACTION)\**\s*:\s*\**\s*(.*)$/i;

/** Takes the notes off the end of a reply. Words in the middle that happen to look like one are left alone. */
export const readInkling = (text: string) => {
  const lines = text.trim().split("\n");
  let evidence_ids: string[] = [];
  let reaction = "none";
  while (lines.length) {
    const last = lines[lines.length - 1];
    const note = last.match(NOTE);
    if (!note && last.trim()) break;
    lines.pop();
    if (!note) continue;
    if (/^reaction/i.test(note[1])) reaction = note[2].trim().toLowerCase().replace(/[^a-z]/g, "");
    else evidence_ids = note[2].split(",").map((id) => id.trim().replace(/^[[("'`]+|[\])"'`.]+$/g, "")).filter(Boolean);
  }
  return { answer: lines.join("\n").trim(), evidence_ids, reaction, suggested_questions: [] as string[] };
};

type Usage = { prompt_tokens?: number; completion_tokens?: number; total_tokens?: number };
type Payload = { choices?: { finish_reason?: string; message?: { content?: string | null } }[]; usage?: Usage };

export const askInkling = async (apiKey: string, instructions: string, messages: { role: string; content: string }[], brief: boolean) => {
  const response = await fetch(INKLING_URL, {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({
      model: inklingModel(),
      messages: [{ role: "system", content: instructions + FORMAT }, ...messages],
      // The least it can think. It may still think a little, so there is room for that as well as the reply.
      reasoning_effort: "none",
      temperature: brief ? 0.85 : 0.2,
      max_tokens: brief ? 1500 : 2400,
    }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  // The provider's own message can quote the request, so only the status is kept.
  if (!response.ok) throw new Error(`Inkling returned ${response.status}`);
  const payload = await response.json() as Payload;
  const choice = payload.choices?.[0];
  if (choice?.finish_reason === "length") throw new Error("Inkling ran out of room");
  return { output: readInkling(choice?.message?.content ?? ""), usage: payload.usage };
};
