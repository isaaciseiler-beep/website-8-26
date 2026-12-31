import { providerCallLimit } from "./composition-policy.js";
import type { ApiRequest } from "./http.js";

/** Per-instance safeguards for a paid key: a few calls a minute for each visitor, and a ceiling for the day. `each` is one visitor's share of that day. */
export const visitorLimit = ({ perMinute, perDay, dailySetting, each = Infinity }: { perMinute: number; perDay: number; dailySetting: string; each?: number }) => {
  const recent = new Map<string, { time: number; count: number }>();
  let daily = { date: "", count: 0 };
  const today = new Map<string, number>();
  return (request: ApiRequest) => {
    const now = Date.now();
    const forwarded = request.headers?.["x-forwarded-for"];
    const visitor = (Array.isArray(forwarded) ? forwarded[0] : forwarded)?.split(",")[0].trim()
      || request.socket?.remoteAddress || "unknown";
    for (const [id, entry] of recent) if (now - entry.time > 60_000) recent.delete(id);
    const date = new Date(now).toISOString().slice(0, 10);
    if (daily.date !== date) { daily = { date, count: 0 }; today.clear(); }
    const entry = recent.get(visitor) ?? { time: now, count: 0 };
    const used = today.get(visitor) ?? 0;
    if (entry.count >= perMinute || used >= each || daily.count >= providerCallLimit(process.env[dailySetting], perDay)) return false;
    entry.count += 1;
    recent.set(visitor, entry);
    daily.count += 1;
    if (each < Infinity) today.set(visitor, used + 1);
    return true;
  };
};
