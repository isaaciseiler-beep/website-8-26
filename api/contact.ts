import { CONTACT_EMAIL } from "../src/lib/site.js";
import { fromThisSite, readJsonBody, sendJson, type ApiRequest, type ApiResponse } from "../server/http.js";
import { visitorLimit } from "../server/visitor-limit.js";

// https://resend.com/docs/api-reference/emails/send-email
const RESEND_URL = "https://api.resend.com/emails";
// Resend's own address. Without a verified domain it can only write to the address the Resend account was opened with, which is all this needs.
const DEFAULT_FROM = "seiler.page <onboarding@resend.dev>";
/** Nobody fills in three fields faster than this. */
const TOO_FAST_MS = 2500;

const allowSend = visitorLimit({ perMinute: 3, perDay: 60, dailySetting: "CONTACT_DAILY_LIMIT" });
const line = (value: unknown, limit: number) => typeof value === "string" ? value.replace(/[\p{Cc}\s]+/gu, " ").trim().slice(0, limit) : "";

/** Emails a visitor's note to Isaac. It answers "sent" only after the mail service has taken it. */
export default async function handler(request: ApiRequest, response: ApiResponse) {
  // The chat asks this before it takes a note, so nobody writes one that can't be sent.
  if (request.method === "GET") return sendJson(response, 200, { ready: Boolean(process.env.RESEND_API_KEY?.trim()) });
  if (request.method !== "POST") {
    response.setHeader("Allow", "GET, POST");
    return sendJson(response, 405, { error: "Use POST." });
  }
  if (!fromThisSite(request)) return sendJson(response, 403, { error: "Not allowed." });
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) return sendJson(response, 503, { error: "Mail is not set up." });
  try {
    const body = await readJsonBody(request) as Record<string, unknown>;
    const name = line(body.name, 100);
    const email = line(body.email, 200);
    const message = typeof body.message === "string" ? body.message.replace(/\r\n?/g, "\n").trim().slice(0, 4000) : "";
    if (!name || message.length < 2 || !/^[^\s@<>,;"]+@[^\s@<>,;"]+\.[^\s@<>,;".]{2,}$/.test(email)) return sendJson(response, 400, { error: "A name, an email address, and a message are needed." });
    // People never see the website field, so only a script fills it in.
    if (line(body.website, 10) || !(Number(body.took) > TOO_FAST_MS)) return sendJson(response, 400, { error: "That looked automated." });
    if (!allowSend(request)) return sendJson(response, 429, { error: "Too many messages. Try again in a minute." });

    const id = line(body.id, 80);
    const result = await fetch(RESEND_URL, {
      method: "POST",
      // The same note sent twice by a shaky connection arrives once.
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json", ...(/^[\w-]{16,}$/.test(id) ? { "Idempotency-Key": id } : {}) },
      body: JSON.stringify({
        from: process.env.CONTACT_FROM?.trim() || DEFAULT_FROM,
        to: [process.env.CONTACT_TO?.trim() || CONTACT_EMAIL],
        reply_to: email,
        subject: `${name} wrote to you on seiler.page`,
        text: `${message}\n\n${name}\n${email}`,
      }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!result.ok) throw new Error(`Resend returned ${result.status}`);
    return sendJson(response, 200, { sent: true });
  } catch (error) {
    // Never the note or the address.
    console.error("Contact mail failed", error instanceof Error ? error.message : "unknown");
    return sendJson(response, 502, { error: "The message could not be sent." });
  }
}
