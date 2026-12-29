import { providerCallLimit } from "./composition-policy.js";
import type { ApiRequest } from "./http.js";

/** Per-instance safeguards for a paid key: a few calls a minute for each visitor, and a ceiling for the day. */
export const visitorLimit = ({ perMinute, perDay, dailySetting }: { perMinute: number; perDay: number; dailySetting: string }) => {
  const recent = new Map<string, { time: number; count: number }>();
  let daily = { date: "", count: 0 };
  return (request: ApiRequest) => {
    const now = Date.now();
    const forwarded = request.headers?.["x-forwarded-for"];
    const visitor = (Array.isArray(forwarded) ? forwarded[0] : forwarded)?.split(",")[0].trim()
      || request.socket?.remoteAddress || "unknown";
    for (const [id, entry] of recent) if (now - entry.time > 60_000) recent.delete(id);
    const date = new Date(now).toISOString().slice(0, 10);
    if (daily.date !== date) daily = { date, count: 0 };
    const entry = recent.get(visitor) ?? { time: now, count: 0 };
    if (entry.count >= perMinute || daily.count >= providerCallLimit(process.env[dailySetting], perDay)) return false;
    entry.count += 1;
    recent.set(visitor, entry);
    daily.count += 1;
    return true;
  };
};
