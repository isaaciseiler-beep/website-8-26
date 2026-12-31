import { type CSSProperties, type KeyboardEvent, type PointerEvent, useState } from "react";
import { ranked } from "@/lib/aiIndexFindings";
import type { LiveProps } from "@/lib/live";

/** Every government is one square, about where it is. The territories are the last row. */
const ROWS = [
  "Alaska,,,,,,,,,,Maine",
  ",,,,,Wisconsin,,,,Vermont,New Hampshire",
  "Washington,Idaho,Montana,North Dakota,Minnesota,Illinois,Michigan,,New York,Rhode Island,Massachusetts",
  "Oregon,Nevada,Wyoming,South Dakota,Iowa,Indiana,Ohio,Pennsylvania,New Jersey,Connecticut,",
  "California,Utah,Colorado,Nebraska,Missouri,Kentucky,West Virginia,Virginia,Maryland,Delaware,",
  ",Arizona,New Mexico,Kansas,Arkansas,Tennessee,North Carolina,South Carolina,District of Columbia,,",
  ",,,Oklahoma,Louisiana,Mississippi,Alabama,Georgia,,,",
  "Hawaii,,,Texas,,,,,Florida,,",
  "Guam,American Samoa,Northern Mariana Islands,,,,,,,Puerto Rico,Virgin Islands",
].map(row => row.split(","));
const WIDE = 11;
/** In the order of the ranking, so the arrow keys go down it. */
const places = ranked.map(one => { const row = ROWS.findIndex(names => names.includes(one.state)); return { ...one, row, column: ROWS[row]?.indexOf(one.state) ?? 0 }; });
export const placed = places.every(({ row }) => row >= 0) && ROWS.flat().filter(Boolean).length === ranked.length;

/** The country in squares, brighter where a government is readier. Point at one, or drag across. */
export default function StateMap({ old, pick }: LiveProps) {
  const [at, setAt] = useState(() => Math.max(0, places.findIndex(({ state }) => state === pick)));
  const { state, compositeScore } = places[at];
  const point = (event: PointerEvent<HTMLElement>) => {
    const { left, top, width, height } = event.currentTarget.getBoundingClientRect();
    const column = Math.floor((event.clientX - left) / width * WIDE), row = Math.floor((event.clientY - top) / height * ROWS.length);
    const next = places.findIndex(place => place.column === column && place.row === row);
    if (next >= 0) setAt(next);
  };
  const key = (event: KeyboardEvent) => {
    const next = { ArrowRight: at + 1, ArrowDown: at + 1, ArrowLeft: at - 1, ArrowUp: at - 1, Home: 0, End: places.length - 1 }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    setAt(Math.max(0, Math.min(places.length - 1, next)));
  };
  return (
    <div className="live-map" data-old={old || undefined}>
      <div className="live-map-plot" data-held="" role="slider" tabIndex={0} aria-label="Governments, best score first" aria-valuemin={1} aria-valuemax={places.length} aria-valuenow={at + 1}
        aria-valuetext={`${state}, score ${Math.round(compositeScore)}, number ${at + 1} of ${places.length}`} onPointerDown={point} onPointerMove={point} onKeyDown={key}>
        {places.map(({ state: name, row, column, compositeScore: score }, index) => <span key={name} data-on={index === at || undefined} style={{ gridArea: `${row + 1} / ${column + 1}`, "--turn": row + column, "--tone": (.1 + .85 * score / 100).toFixed(3) } as CSSProperties}><i /></span>)}
      </div>
      <p className="live-line" aria-hidden="true"><span>{state}</span><span>{Math.round(compositeScore)}</span></p>
    </div>
  );
}
