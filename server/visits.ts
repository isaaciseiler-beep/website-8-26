import { randomUUID } from "node:crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { fromThisSite, readJsonBody, sendJson, type ApiRequest, type ApiResponse } from "./http.js";
import { visitorLimit } from "./visitor-limit.js";

/** The random number that says two visits are the same browser. It is all the cookie holds. */
const COOKIE = "visitor";
/** The cookie, the choice, and every stored visit last this long. Written out on the privacy page too. */
const DAYS = 180;
const TABLE = "site_visits";
/** Where a visitor has to say yes first: the EU, the rest of the EEA, the UK and Switzerland with their territories, and other places that ask for it or may soon. */
const ASKS_FIRST = new Set(("AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE IS LI NO GB CH "
  + "GG JE IM GI AX GF GP MQ RE YT MF BL PM AD MC SM VA BR CN ID IN KR SA TH TR VN").split(" "));
const PAGE = /^\/(?:(?:about|work|photos|agents|projects\/[a-z0-9-]{1,100}|writing(?:\/[a-z0-9-]{1,100})?)\/?)?$/;
const QUESTION = /^[a-z0-9-]{1,100}$/;
const HOST = /^[a-z0-9.-]{1,100}$/;
const BOT = /bot|crawl|spider|slurp|headless|preview|lighthouse/i;
const UUID = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

const allowed = visitorLimit({ perMinute: 60, perDay: 20_000, dailySetting: "VISITS_DAILY_LIMIT" });
const header = (request: ApiRequest, name: string) => String(request.headers[name] ?? "");
const production = () => process.env.VERCEL_ENV === "production";

let client: SupabaseClient | null = null;
const storage = () => {
  const url = process.env.SUPABASE_URL?.trim(), key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !key) return null;
  return client ??= createClient(url, key, { auth: { persistSession: false } });
};

/** Unknown counts as somewhere that asks first. Quebec does, and the rest of Canada doesn't. */
export const asksFirst = (country: string, region = "") => !/^[A-Z]{2}$/.test(country) || country === "XX" || ASKS_FIRST.has(country) || country === "CA" && region === "QC";

const setCookie = (response: ApiResponse, id: string, seconds: number) =>
  response.setHeader("Set-Cookie", `${COOKIE}=${id}; Path=/; Max-Age=${seconds}; HttpOnly; Secure; SameSite=Lax`);

/**
 * Counts one visit, or one tapped question, for a visitor who may be counted, and says which note to show.
 * The rules live here and not only in the page, so nothing the page gets wrong can set a cookie.
 */
export async function visitsHandler(request: ApiRequest, response: ApiResponse) {
  if (!["POST", "DELETE"].includes(request.method ?? "")) { sendJson(response, 405, { error: "Method not allowed" }); return; }
  if (!fromThisSite(request)) { sendJson(response, 403, { error: "Not allowed." }); return; }
  if (!allowed(request)) { sendJson(response, 429, { error: "Too many visits." }); return; }
  const kept = header(request, "cookie").split("; ").find(part => part.startsWith(`${COOKIE}=`))?.slice(COOKIE.length + 1) ?? "";
  const known = UUID.test(kept) ? kept : undefined;
  const store = storage();
  try {
    // Turning cookies off forgets the past too.
    if (request.method === "DELETE") {
      setCookie(response, "", 0);
      if (known && store) {
        const { error } = await store.from(TABLE).delete().eq("visitor", known);
        if (error) throw new Error(error.message);
      }
      sendJson(response, 200, { note: null });
      return;
    }
    const body = await readJsonBody(request) as Record<string, unknown>;
    const { kind, name, said } = body;
    if (kind !== "page" && kind !== "question" || typeof name !== "string" || !(kind === "page" ? PAGE : QUESTION).test(name)) {
      sendJson(response, 400, { error: "A page or a question is required." });
      return;
    }
    const agent = header(request, "user-agent");
    // With nowhere to keep visits, the live site sets no cookie and asks for nothing.
    if (header(request, "sec-gpc") === "1" || said === "no" || BOT.test(agent) || production() && !store) { sendJson(response, 200, { note: null }); return; }
    const country = header(request, "x-vercel-ip-country");
    // Previews can show either note.
    const asks = !production() && (body.as === "ask" || body.as === "tell") ? body.as === "ask" : asksFirst(country, header(request, "x-vercel-ip-country-region"));
    if (asks && said !== "yes") { sendJson(response, 200, { note: "ask" }); return; }
    const visitor = known ?? randomUUID();
    if (!known) setCookie(response, visitor, DAYS * 86_400);
    if (store) {
      const { error } = await store.from(TABLE).insert({
        visitor, kind, name: name.length > 1 ? name.replace(/\/$/, "") : name,
        came_from: typeof body.from === "string" && HOST.test(body.from) ? body.from : null,
        country: /^[A-Z]{2}$/.test(country) ? country : null,
        device: /mobi|android|iphone|ipad/i.test(agent) ? "phone" : "computer",
        live: production(),
      });
      if (error) throw new Error(error.message);
      // Every new visitor clears out what is too old to keep.
      if (!known) {
        const { error: stale } = await store.from(TABLE).delete().lt("at", new Date(Date.now() - DAYS * 86_400_000).toISOString());
        if (stale) throw new Error(stale.message);
      }
    }
    sendJson(response, 200, { note: said === "yes" || said === "seen" ? null : "tell", on: true });
  } catch (error) {
    console.error(JSON.stringify({ event: "visits.error", message: error instanceof Error ? error.message : String(error) }));
    if (!response.headersSent) sendJson(response, 500, { error: "That visit could not be counted." });
  }
}
