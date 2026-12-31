-- Visits to the site, kept for 180 days (server/visits.ts). Run once in the Supabase SQL editor.
-- No names, IP addresses, or typed words. `visitor` is the random number in the visitor's cookie.
create table if not exists public.site_visits (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  visitor uuid not null,
  kind text not null check (kind in ('page', 'question')),
  name text not null check (char_length(name) <= 120),
  came_from text,
  country text,
  device text,
  live boolean not null default false
);
create index if not exists site_visits_visitor on public.site_visits (visitor, at);
create index if not exists site_visits_at on public.site_visits (at);

-- Only the site's server can read or write it.
alter table public.site_visits enable row level security;
revoke all on public.site_visits from anon, authenticated;
grant select, insert, delete on public.site_visits to service_role;

-- One row for each visitor: how many days they came, how they first arrived, and every page in order.
create or replace view public.visitor_journeys with (security_invoker = true) as
select visitor, min(at) as first_visit, max(at) as last_visit,
  count(distinct at::date) as days_visited,
  (array_agg(came_from order by at) filter (where came_from is not null))[1] as first_came_from,
  max(country) as country,
  string_agg(name, ' > ' order by at) filter (where kind = 'page') as pages
from public.site_visits where live group by visitor order by last_visit desc;

-- The suggested questions people tap most.
create or replace view public.tapped_questions with (security_invoker = true) as
select name as question, count(*) as taps, count(distinct visitor) as visitors
from public.site_visits where live and kind = 'question' group by name order by taps desc;

revoke all on public.visitor_journeys, public.tapped_questions from anon, authenticated;
