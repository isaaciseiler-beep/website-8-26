import { createHash, createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { database, type Query } from "./db.js";
import { fromThisSite, readJsonBody, sendJson, type ApiRequest, type ApiResponse } from "./http.js";
import { forgetOld, forgetVisitor, knownVisitor, production, UNCOUNTED } from "./visits.js";
import { visitorLimit } from "./visitor-limit.js";

const COOKIE = "admin";
const HOURS = 12;
const TRIES = 5;
const STEP = 30;

const limit = () => visitorLimit({ perMinute: 10, perDay: 500, dailySetting: "ADMIN_DAILY_LIMIT" });
const allowed = limit(), allowedKnown = limit();

/** The secret Google Authenticator holds too. It lives only in Vercel's settings. 160 bits, as the setup page makes it. */
const secret = () => {
  const text = process.env.ADMIN_SECRET?.replace(/\s/g, "").toUpperCase() ?? "";
  return /^[A-Z2-7]{32,}$/.test(text) ? text : null;
};
const bytes = (text: string) => {
  const bits = [...text].map(letter => "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567".indexOf(letter).toString(2).padStart(5, "0")).join("");
  return Buffer.from(bits.match(/.{8}/g)!.map(byte => parseInt(byte, 2)));
};
/** The six digits for one half-minute (RFC 6238). */
export const codeAt = (key: string, step: number) => {
  const count = Buffer.alloc(8);
  count.writeBigUInt64BE(BigInt(step));
  const hash = createHmac("sha1", bytes(key)).update(count).digest();
  return String((hash.readUInt32BE(hash[19] & 15) & 0x7fffffff) % 1_000_000).padStart(6, "0");
};
const same = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

/** The cookie is an end time and a signature only this secret can make, so a new secret signs everyone out. */
const sign = (key: string, text: string) => createHmac("sha256", bytes(key)).update(text).digest("hex");
const signed = (key: string, until: number) => `${until}.${sign(key, `admin session ${until}`)}`;
const cookieOf = (request: ApiRequest, name: string) => String(request.headers.cookie ?? "").split("; ").find(part => part.startsWith(`${name}=`))?.slice(name.length + 1) ?? "";
const signedIn = (request: ApiRequest, key: string) => {
  const kept = cookieOf(request, COOKIE);
  const until = Number(kept.split(".")[0]);
  return Number.isSafeInteger(until) && until > Date.now() && same(kept, signed(key, until));
};
/** With no Domain, the browser sends it to this one address and no other. */
const session = (value: string, seconds: number) => `${COOKIE}=${value}; Path=/api/admin; Max-Age=${seconds}; HttpOnly; Secure; SameSite=Strict`;

/** A browser that has signed in before. It opens nothing by itself: a code is still needed. */
const BROWSER = "admin_browser";
const BROWSER_DAYS = 180;
const signedBrowser = (key: string, id: string, until: number) => `${id}.${until}.${sign(key, `admin browser ${id} ${until}`)}`;
const knownBrowser = (request: ApiRequest, key: string) => {
  const kept = cookieOf(request, BROWSER);
  const [id, end] = kept.split("."), until = Number(end);
  return Number.isSafeInteger(until) && until > Date.now() && same(kept, signedBrowser(key, id, until)) ? id : undefined;
};
const remember = (key: string, id: string = randomUUID()) =>
  `${BROWSER}=${signedBrowser(key, id, Date.now() + BROWSER_DAYS * 86_400_000)}; Path=/api/admin; Max-Age=${BROWSER_DAYS * 86_400}; HttpOnly; Secure; SameSite=Strict`;

/** Once the site is live, this answers only at its own address. Previews answer anywhere. */
const ADDRESS = "admin.seiler.page";
const hostOf = (request: ApiRequest) => String(request.headers.host ?? "").toLowerCase();
/** Unlike the session, this one covers seiler.page too, and holds nothing but a 1. */
const uncounted = (request: ApiRequest) => `${UNCOUNTED}=1; Path=/; Max-Age=34560000; HttpOnly; Secure; SameSite=Lax${hostOf(request) === ADDRESS ? "; Domain=seiler.page" : ""}`;

async function tryCode(query: Query, key: string, code: string, browser?: string): Promise<"in" | "wrong" | "locked"> {
  const name = (text: string) => createHash("sha256").update(text).digest("hex");
  const door = name(`admin door ${key}`), own = browser ? name(`admin door ${key} ${browser}`) : door;
  await query("insert into admin_door (secret) values ($1), ($2) on conflict do nothing", [door, own]);
  const counted = await query(`update admin_door set misses = misses + 1,
    locked_until = case when (misses + 1) % ${TRIES} = 0 then now() + least(1440, 15 * power(2, least(10, (misses + 1) / ${TRIES} - 1))) * interval '1 minute' else locked_until end
    where secret = $1 and (locked_until is null or locked_until <= now()) returning misses`, [own]);
  if (!counted.length) return "locked";
  const now = Math.floor(Date.now() / 1000 / STEP);
  // The one just before still counts, for a slow typist.
  const step = [now, now - 1].find(at => same(codeAt(key, at), code));
  if (step === undefined) return "wrong";
  // Kept in one place for every browser, so a code works once.
  const opened = await query("update admin_door set last_step = $2 where secret = $1 and last_step < $2 returning secret", [door, step]);
  if (!opened.length) return "wrong";
  await query("update admin_door set misses = 0, locked_until = null where secret = $1", [own]);
  return "in";
}

/** Days are Isaac's, in Seattle. */
const DAY = "(at at time zone 'America/Los_Angeles')::date";
export async function visitorNumbers(query: Query, days: number, live: boolean) {
  const from = `${DAY} > (now() at time zone 'America/Los_Angeles')::date - $1::int and live = $2`;
  const ask = (text: string) => query(text, [days, live]);
  const top = (column: string, where: string, most = 5) => ask(`select ${column} as name, count(*)::int as count from site_visits where ${from} and ${where} group by 1 order by 2 desc, 1 limit ${most}`);
  const [totals, daily, pages, sources, countries, questions, returning] = await Promise.all([
    ask(`select count(*) filter (where kind = 'page')::int as views, count(*) filter (where kind = 'page' and device = 'phone')::int as phones, count(distinct visitor)::int as visitors,
      count(distinct visitor) filter (where visitor in (select visitor from site_visits where visitor is not null and live = $2 group by visitor having count(distinct ${DAY}) > 1))::int as returning
      from site_visits where ${from}`),
    ask(`select to_char(day, 'YYYY-MM-DD') as day, (select count(*)::int from site_visits where ${DAY} = day::date and live = $2 and kind = 'page') as views
      from generate_series((now() at time zone 'America/Los_Angeles')::date - $1::int + 1, (now() at time zone 'America/Los_Angeles')::date, interval '1 day') as day order by 1`),
    top("name", "kind = 'page'"),
    top("came_from", "kind = 'page' and came_from is not null"),
    top("country", "kind = 'page' and country is not null", 250),
    top("name", "kind = 'question'"),
    ask(`select (array_agg(came_from order by at) filter (where came_from is not null))[1] as "from", count(distinct ${DAY})::int as days,
      to_char(max(at) at time zone 'America/Los_Angeles', 'YYYY-MM-DD') as last, (array_agg(name order by at) filter (where kind <> 'question'))[1:30] as pages
      from site_visits where visitor is not null and live = $2 group by visitor
      having count(distinct ${DAY}) > 1 and max(${DAY}) > (now() at time zone 'America/Los_Angeles')::date - $1::int order by max(at) desc limit 5`),
  ]);
  return { totals: totals[0], daily, pages, sources, countries, questions, returning };
}

/** The door to /admin, and what is behind it. */
export async function adminHandler(request: ApiRequest, response: ApiResponse) {
  const { method } = request;
  if (production() && hostOf(request) !== ADDRESS) { sendJson(response, 404, { error: "Not found" }); return; }
  if (!["GET", "POST", "DELETE"].includes(method ?? "")) { sendJson(response, 405, { error: "Method not allowed" }); return; }
  if (method !== "GET" && !fromThisSite(request)) { sendJson(response, 403, { error: "Not allowed." }); return; }
  if (method === "DELETE") { response.setHeader("Set-Cookie", session("", 0)); sendJson(response, 200, { state: "code" }); return; }
  const key = secret(), query = database();
  if (!key || !query) { sendJson(response, 503, { state: "setup", secret: Boolean(key), database: Boolean(query) }); return; }
  try {
    if (method === "POST") {
      const browser = knownBrowser(request, key);
      if (!(browser ? allowedKnown : allowed)(request)) { sendJson(response, 429, { state: "locked" }); return; }
      const { code } = await readJsonBody(request) as { code?: unknown };
      if (typeof code !== "string" || !/^\d{6}$/.test(code)) { sendJson(response, 400, { state: "wrong" }); return; }
      const answer = await tryCode(query, key, code, browser);
      if (answer !== "in") { sendJson(response, answer === "locked" ? 429 : 401, { state: answer }); return; }
      response.setHeader("Set-Cookie", [session(signed(key, Date.now() + HOURS * 3_600_000), HOURS * 3600), uncounted(request), remember(key, browser)]);
      sendJson(response, 200, { state: "in" });
      return;
    }
    if (!signedIn(request, key)) { sendJson(response, 401, { state: "code" }); return; }
    const asked = Number(new URL(request.url ?? "/", "http://localhost").searchParams.get("days"));
    const days = [7, 30, 90].includes(asked) ? asked : 30;
    // Renewed on every visit here, so it outlasts the session. What this browser did before goes from the numbers.
    response.setHeader("Set-Cookie", [uncounted(request), remember(key, knownBrowser(request, key))]);
    const visitor = knownVisitor(request);
    if (visitor) await forgetVisitor(visitor);
    await forgetOld();
    sendJson(response, 200, { state: "in", days, ...await visitorNumbers(query, days, production()) });
  } catch (error) {
    console.error(JSON.stringify({ event: "admin.error", message: error instanceof Error ? error.message : String(error) }));
    if (!response.headersSent) sendJson(response, 502, { state: "down" });
  }
}
