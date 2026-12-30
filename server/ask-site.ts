import chatHandler from "../api/chat.js";
import { SITE_URL } from "../src/lib/site.js";
import type { ApiRequest, ApiResponse } from "./http.js";
import { visitorLimit } from "./visitor-limit.js";

export const MAX_QUESTION_CHARS = 300;
// The site's chat runs on a paid key. Agents and terminals get a smaller share than visitors on the page.
const allowQuestion = visitorLimit({ perMinute: 5, perDay: 60, dailySetting: "ASK_DAILY_CALL_LIMIT" });

type ChatReply = { message?: string; contact?: string; sources?: { title: string; url?: string }[] };

/** Puts one question to the site's chat and returns its answer as plain text. /ask and the MCP server share it. */
export const askSite = async (request: ApiRequest | undefined, asked: string): Promise<{ status: number; text: string }> => {
  const question = asked.trim();
  if (!question) return { status: 400, text: `Ask something: ${SITE_URL}/ask?q=What+does+Isaac+do` };
  if (question.length > MAX_QUESTION_CHARS) return { status: 400, text: `Please keep the question under ${MAX_QUESTION_CHARS} characters.` };
  const from = { headers: request?.headers ?? {}, socket: request?.socket } as ApiRequest;
  if (!allowQuestion(from)) return { status: 429, text: `The chat is busy. Try again in a minute, or read the whole site at ${SITE_URL}/site.md` };
  try {
    let body = "";
    const captured = { statusCode: 200, setHeader: () => undefined, end: (text = "") => { body = text; } } as unknown as ApiResponse;
    await chatHandler({ ...from, method: "POST", body: { brief: true, messages: [{ role: "user", content: question }] } } as ApiRequest, captured);
    const { message, contact, sources = [] } = JSON.parse(body) as ChatReply;
    if (captured.statusCode !== 200 || !message) throw new Error(`The chat returned ${captured.statusCode}`);
    // There is no form to fill in here, so a visitor who wants to write gets the address.
    if (contact === "form") return { status: 200, text: "You can reach Isaac at isaaciseiler@gmail.com." };
    const links = contact ? ["Email: isaaciseiler@gmail.com"] : sources.flatMap(({ title, url }) => url ? [`${title}: ${new URL(url, SITE_URL).href}`] : []);
    return { status: 200, text: [message, ...links].join("\n\n") };
  } catch (error) {
    console.error(JSON.stringify({ event: "ask.error", message: error instanceof Error ? error.message : String(error) }));
    return { status: 502, text: `The chat isn't answering. The whole site is at ${SITE_URL}/site.md` };
  }
};
