import type { CSSProperties } from "react";
import type { LiveProps } from "@/lib/live";
import { roles } from "@/lib/resume";
import { useScrub } from "./useScrub";

/** The résumé gives years and not months, so every bar covers whole years. */
const spans = roles.map(role => {
  const years = (role.years ?? "").match(/\d{4}/g)!.map(Number);
  return { ...role, from: years[0], to: /now/i.test(role.years ?? "") ? Math.max(years[0], new Date().getFullYear()) : years[1] ?? years[0], now: /now/i.test(role.years ?? "") };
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
        {spans.map(({ name, from, to, now }, index) => <span key={name}><i data-now={now || undefined} style={{ "--near": near(Math.abs(index - at)), "--turn": spans.length - 1 - index, gridColumn: `${from - FIRST + 1} / ${to - FIRST + 2}` } as CSSProperties} /></span>)}
      </div>
      <p className="live-years" aria-hidden="true">{YEARS.map(year => <span key={year} data-on={year >= role.from && year <= role.to || undefined}>{year}</span>)}</p>
      <p className="live-line live-job" aria-hidden="true"><span>{role.name}</span><span>{role.detail}</span></p>
    </div>
  );
}
