import { randomUUID } from "node:crypto";
import { database } from "./db.js";
import { fromThisSite, readJsonBody, sendJson, type ApiRequest, type ApiResponse } from "./http.js";
import { visitorLimit } from "./visitor-limit.js";

/** The random number that says two visits are the same browser. It is all the cookie holds. */
const COOKIE = "visitor";
/** The cookie, the choice, and every stored visit last this long. Written out on the privacy page too. */
export const DAYS = 180;
/** Where a visitor has to say yes first: the EU, the rest of the EEA, the UK and Switzerland with their territories, and other places that ask for it or may soon. */
const ASKS_FIRST = new Set(("AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE IS LI NO GB CH "
  + "GG JE IM GI AX GF GP MQ RE YT MF BL PM AD MC SM VA BR CN ID IN KR SA TH TR VN").split(" "));
/** Isaac's own browser, once it has signed in to the admin page (admin.ts). It isn't counted, on any seiler.page address. */
export const UNCOUNTED = "uncounted";
const PAGE = /^\/(?:(?:about|work|photos|agents|projects\/[a-z0-9-]{1,100}|writing(?:\/[a-z0-9-]{1,100})?)\/?)?$/;
const QUESTION = /^[a-z0-9-]{1,100}$/;
const HOST = /^[a-z0-9.-]{1,100}$/;
const BOT = /bot|crawl|spider|slurp|headless|preview|lighthouse/i;
const UUID = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

const allowed = visitorLimit({ perMinute: 60, perDay: 20_000, dailySetting: "VISITS_DAILY_LIMIT" });
const header = (request: ApiRequest, name: string) => String(request.headers[name] ?? "");
export const production = () => process.env.VERCEL_ENV === "production";

/** The visitor's number, if this browser has one. */
export const knownVisitor = (request: ApiRequest) => {
  const kept = header(request, "cookie").split("; ").find(part => part.startsWith(`${COOKIE}=`))?.slice(COOKIE.length + 1) ?? "";
  return UUID.test(kept) ? kept : undefined;
};
export const forgetVisitor = async (id: string) => { await database()?.("delete from site_visits where visitor = $1", [id]); };

/** Unknown counts as somewhere that asks first. Quebec does, and the rest of Canada doesn't. */
export const asksFirst = (country: string, region = "") => !/^[A-Z]{2}$/.test(country) || country === "XX" || ASKS_FIRST.has(country) || country === "CA" && region === "QC";

const setCookie = (response: ApiResponse, id: string, seconds: number) =>
  response.setHeader("Set-Cookie", `${COOKIE}=${id}; Path=/; Max-Age=${seconds}; HttpOnly; Secure; SameSite=Lax`);

/**
 * Counts one page view, or one tapped question, and says which note to show. Page views are counted for everyone, and
 * carry the visitor's number only when they may be remembered. The rules live here and not only in the page, so nothing
 * the page gets wrong can set a cookie.
 */
export async function visitsHandler(request: ApiRequest, response: ApiResponse) {
  if (!["POST", "DELETE"].includes(request.method ?? "")) { sendJson(response, 405, { error: "Method not allowed" }); return; }
  if (!fromThisSite(request)) { sendJson(response, 403, { error: "Not allowed." }); return; }
  if (!allowed(request)) { sendJson(response, 429, { error: "Too many visits." }); return; }
  const known = knownVisitor(request);
  const query = database();
  try {
    // Turning cookies off forgets the past too.
    if (request.method === "DELETE") {
      setCookie(response, "", 0);
      if (known) await forgetVisitor(known);
      sendJson(response, 200, { note: null });
      return;
    }
    const body = await readJsonBody(request) as Record<string, unknown>;
    const { kind, name, said } = body;
    // "accept" is the page someone was on when they said yes. That view is already counted, so it only starts their journey.
    if (kind !== "page" && kind !== "accept" && kind !== "question" || typeof name !== "string" || !(kind === "question" ? QUESTION : PAGE).test(name)) {
      sendJson(response, 400, { error: "A page or a question is required." });
      return;
    }
    const agent = header(request, "user-agent");
    // With nowhere to keep visits, the live site sets no cookie and asks for nothing.
    const own = header(request, "cookie").split("; ").includes(`${UNCOUNTED}=1`) && !(!production() && body.as);
    // What was counted in this browser before he signed in goes too.
    if (own && known) { setCookie(response, "", 0); await forgetVisitor(known); }
    if (own || BOT.test(agent) || production() && !query) { sendJson(response, 200, { note: null }); return; }
    const country = header(request, "x-vercel-ip-country");
    const refused = said === "no" || header(request, "sec-gpc") === "1";
    // Previews can show either note.
    const asks = !production() && (body.as === "ask" || body.as === "tell") ? body.as === "ask" : asksFirst(country, header(request, "x-vercel-ip-country-region"));
    const remember = !refused && (!asks || said === "yes");
    const visitor = remember ? known ?? randomUUID() : null;
    if (visitor && !known) setCookie(response, visitor, DAYS * 86_400);
    if (visitor || kind === "page") {
      await query?.("insert into site_visits (visitor, kind, name, came_from, country, device, live) values ($1, $2, $3, $4, $5, $6, $7)", [
        visitor, kind, name.length > 1 ? name.replace(/\/$/, "") : name,
        typeof body.from === "string" && HOST.test(body.from) ? body.from.replace(/^www\./, "") : null,
        /^[A-Z]{2}$/.test(country) ? country : null,
        /mobi|android|iphone|ipad/i.test(agent) ? "phone" : "computer",
        production(),
      ]);
    }
    // Every new visitor clears out what is too old to keep.
    if (visitor && !known) await forgetOld();
    sendJson(response, 200, { note: refused || said === "yes" ? null : asks ? "ask" : said === "seen" ? null : "tell", on: remember });
  } catch (error) {
    console.error(JSON.stringify({ event: "visits.error", message: error instanceof Error ? error.message : String(error) }));
    if (!response.headersSent) sendJson(response, 500, { error: "That visit could not be counted." });
  }
}

export const forgetOld = async () => { await database()?.("delete from site_visits where at < now() - $1 * interval '1 day'", [DAYS]); };
