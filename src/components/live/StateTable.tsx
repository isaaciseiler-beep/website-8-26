import { type CSSProperties, useMemo, useState } from "react";
import { money, ranked } from "@/lib/aiIndexFindings";
import type { LiveProps } from "@/lib/live";

type State = typeof ranked[number];
const COLUMNS: { name: string; of: (state: State) => number; show: (state: State) => string }[] = [
  { name: "Score", of: state => state.compositeScore, show: state => String(Math.round(state.compositeScore)) },
  { name: "Budget", of: state => state.budgetBillions, show: state => money(state.budgetBillions < 10 ? state.budgetBillions : Math.round(state.budgetBillions)) },
  { name: "Staff", of: state => state.workforce, show: state => `${Math.round(state.workforce / 1000)}K` },
];
const SHOWN = 6;

/** The top six by whichever column was tapped. Rows that stay trade places, and new ones come up from below the last. */
export default function StateTable({ old }: LiveProps) {
  const [by, setBy] = useState(0);
  const places = useMemo(() => new Map([...ranked].sort((a, b) => COLUMNS[by].of(b) - COLUMNS[by].of(a)).map((state, place) => [state.state, place])), [by]);
  return (
    <div className="live-table" role="table" aria-label={`Top ${SHOWN} governments by ${COLUMNS[by].name.toLowerCase()}`} aria-rowcount={ranked.length + 1} data-old={old || undefined}>
      <div className="live-row live-head" role="row">
        <span role="columnheader"><span className="sr-only">Government</span></span>
        {COLUMNS.map(({ name }, index) => <span key={name} role="columnheader" aria-sort={by === index ? "descending" : "none"}><button type="button" data-on={by === index || undefined} onClick={() => setBy(index)}>{name}</button></span>)}
      </div>
      <div className="live-rows" role="rowgroup" style={{ "--rows": SHOWN } as CSSProperties}>
        {ranked.map(state => {
          const place = places.get(state.state)!;
          return (
            <div key={state.state} className="live-row" role="row" aria-rowindex={place + 2} aria-hidden={place >= SHOWN || undefined} style={{ "--place": Math.min(place, SHOWN) } as CSSProperties}>
              <span role="rowheader">{state.state}</span>
              {COLUMNS.map(({ name, show }, index) => <span key={name} role="cell" data-on={by === index || undefined}>{show(state)}</span>)}
            </div>
          );
        })}
      </div>
    </div>
  );
}
