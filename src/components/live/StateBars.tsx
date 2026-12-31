import { type CSSProperties, useState } from "react";
import { money, ranked } from "@/lib/aiIndexFindings";
import type { LiveProps } from "@/lib/live";
import { useScrub } from "./useScrub";

const MOST = { score: 100, budget: Math.max(...ranked.map(state => state.budgetBillions)) };
const BY = ["score", "budget"] as const;
const NAMES = { score: "Score", budget: "Budget" };

/** Every government as one bar, best score first. The order holds when the bars turn into budgets, so what money does and doesn't buy is plain to see. */
export default function StateBars({ old }: LiveProps) {
  const [by, setBy] = useState<typeof BY[number]>("score");
  const { at, held } = useScrub(ranked.length, "x", old);
  const state = ranked[at];
  const value = by === "score" ? String(Math.round(state.compositeScore)) : money(state.budgetBillions);
  return (
    <div className="live-bars" data-old={old || undefined}>
      <div className="live-bars-plot" {...held} aria-label="Governments, best score first" aria-valuetext={`${state.state}, ${NAMES[by].toLowerCase()} ${value}, number ${at + 1} of ${ranked.length}`}>
        {ranked.map((one, index) => <i key={one.state} data-on={index === at || undefined} style={{ "--turn": index, "--tall": Math.max(.012, (by === "score" ? one.compositeScore : one.budgetBillions) / MOST[by]) } as CSSProperties} />)}
      </div>
      <p className="live-line" aria-hidden="true"><span>{state.state}</span><span>{value}</span></p>
      <div className="live-switch" role="group" aria-label="Show" data-at={BY.indexOf(by)}>
        {BY.map(one => <button key={one} type="button" aria-pressed={by === one} onClick={() => setBy(one)}>{NAMES[one]}</button>)}
      </div>
    </div>
  );
}
