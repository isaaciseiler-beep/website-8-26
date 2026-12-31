import { providerCallLimit } from "./composition-policy.js";
import { database } from "./db.js";

/** What Isaac agreed to pay for in a day, across every copy of the site and the preview. A setting can lower it, never raise it. */
const MOST_A_DAY = 100;
/** With no database there is nothing to share a count in, so each running copy gets only this many. */
const ALONE = 20;
/** A database that is waking up gets this long. */
const PATIENCE = 3_000;
let own = { day: "", used: 0 };
/** For tests. */
export const resetBudget = () => { own = { day: "", used: 0 }; };

/** Takes one paid AI call out of the day, before it is made. False means the day is spent, and the site answers from what is written.
 * If the count can't be read, the answer is no: a quiet AI is better than a surprise bill. */
export const takeAiCall = async (): Promise<boolean> => {
  const day = new Date().toISOString().slice(0, 10);
  const most = Math.min(MOST_A_DAY, providerCallLimit(process.env.CHAT_DAILY_CALL_LIMIT, MOST_A_DAY));
  if (most <= 0) return false;
  const query = database();
  if (!query) {
    if (own.day !== day) own = { day, used: 0 };
    if (own.used >= Math.min(ALONE, most)) return false;
    own.used += 1;
    return true;
  }
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    // One statement counts and checks, so two servers can't both take the last one.
    const taken = await Promise.race([
      query("insert into ai_calls (day, used) values ($1::date, 1) on conflict (day) do update set used = ai_calls.used + 1 where ai_calls.used < $2::int returning used", [day, most]),
      new Promise<never>((_, reject) => { timer = setTimeout(() => reject(new Error("The database took too long")), PATIENCE); }),
    ]);
    return taken.length > 0;
  } catch (error) {
    console.warn(JSON.stringify({ event: "ai.budget_unread", reason: error instanceof Error ? error.message.slice(0, 120) : "unknown" }));
    return false;
  } finally { clearTimeout(timer); }
};
