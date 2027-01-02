import type { CSSProperties } from "react";
import type { LiveProps } from "@/lib/live";
import { roleMonths, roles } from "@/lib/resume";
import { useScrub } from "./useScrub";

/** Months since year 0, so a bar can start and end inside a year. */
const month = (date?: string) => date ? Number(date.slice(0, 4)) * 12 + Number(date.slice(5)) - 1 : undefined;
/** Every bar runs from its first month to its last. Where a month isn't known, that end covers the whole year. */
const spans = roles.map(role => {
  const now = /now/i.test(role.years ?? ""), known = roleMonths[role.name];
  const years = (role.years ?? "").match(/\d{4}/g)!.map(Number), today = new Date();
  const from = years[0], to = now ? Math.max(from, today.getFullYear()) : years[1] ?? from;
  const start = month(known?.from) ?? from * 12, end = (month(known?.to) ?? to * 12 + 11) + 1;
  // A job that is still going is solid up to this month, then fades.
  const solid = Math.min(.85, (today.getFullYear() * 12 + today.getMonth() + 1 - start) / (end - start));
  return { ...role, from, to, start, end, now, solid };
});
const FIRST = Math.min(...spans.map(({ from }) => from)), LAST = Math.max(...spans.map(({ to }) => to));
const YEARS = Array.from({ length: LAST - FIRST + 1 }, (_, index) => FIRST + index);

/** The light falls off over the jobs on either side, so it glides from one to the next. */
const near = (away: number) => [1, .46, .32][away] ?? .25;

/** Every job on one line of years, newest at the top. */
export default function Career({ old }: LiveProps) {
  const { at, held } = useScrub(spans.length, "y", old);
  const role = spans[at];
  return (
    <div className="live-career" data-old={old || undefined} style={{ "--years": YEARS.length } as CSSProperties}>
      <div className="live-career-plot" {...held} aria-label="Jobs, newest first" aria-orientation="vertical" aria-valuetext={`${role.name}, ${role.detail}, ${role.years}`}>
        {spans.map(({ name, start, end, now, solid }, index) => <span key={name}><i data-now={now || undefined} style={{ "--near": near(Math.abs(index - at)), "--turn": spans.length - 1 - index, "--solid": `${solid * 100}%`, gridColumn: `${start - FIRST * 12 + 1} / ${end - FIRST * 12 + 1}` } as CSSProperties} /></span>)}
      </div>
      <p className="live-years" aria-hidden="true">{YEARS.map(year => <span key={year} data-on={year >= role.from && year <= role.to || undefined}>{year}</span>)}</p>
      <p className="live-line live-job" aria-hidden="true"><span>{role.name}</span><span>{role.detail}</span></p>
    </div>
  );
}
