import { neon } from "@neondatabase/serverless";

/** One small Postgres database (Neon, free plan) for visits and the admin door. It makes its own tables, so there is nothing to run by hand. */
export type Row = Record<string, unknown>;
export type Query = (text: string, values?: unknown[]) => Promise<Row[]>;

const TABLES = [
  // `visitor` is the random ID in the visitor's cookie, and empty for everyone counted without one. No names, IP addresses, or typed words.
  `create table if not exists site_visits (
    id bigint generated always as identity primary key,
    at timestamptz not null default now(),
    visitor uuid,
    kind text not null check (kind in ('page', 'accept', 'question')),
    name text not null,
    came_from text,
    country text,
    device text,
    live boolean not null
  )`,
  "create index if not exists site_visits_visitor on site_visits (visitor, at)",
  "create index if not exists site_visits_at on site_visits (at)",
  // Wrong codes, counted across everyone who tries. A new secret starts a new row.
  `create table if not exists admin_door (
    secret text primary key,
    misses int not null default 0,
    locked_until timestamptz,
    last_step bigint not null default 0
  )`,
  // Paid AI calls so far, one row a day (ai-budget.ts). Nothing about who asked or what.
  "create table if not exists ai_calls (day date primary key, used int not null)",
];

let run: Query | null = null;
let ready: Promise<void> | null = null;
/** For tests, which bring their own Postgres. */
export const bringQuery = (query: Query | null) => { run = query; ready = null; };

export const database = (): Query | null => {
  const url = process.env.DATABASE_URL?.trim();
  if (!run && !url) return null;
  if (!run) {
    const sql = neon(url!);
    run = (text, values = []) => sql.query(text, values) as Promise<Row[]>;
  }
  const query = run;
  return async (text, values) => {
    ready ??= (async () => { for (const table of TABLES) await query(table); })();
    try { await ready; } catch (error) {
      ready = null;
      // Two servers making the same table at once: the other one made it.
      if (!["23505", "42P07"].includes(String((error as { code?: string }).code))) throw error;
    }
    return query(text, values);
  };
};
