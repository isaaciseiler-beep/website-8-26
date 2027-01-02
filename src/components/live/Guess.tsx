import { type CSSProperties, useState } from "react";
import { ranked } from "@/lib/aiIndexFindings";
import type { LiveProps } from "@/lib/live";

const PAIRS = [["California", "Texas"], ["New York", "Georgia"], ["Utah", "Florida"], ["Ohio", "Alabama"], ["Michigan", "Mississippi"]].map(pair => pair.map(name => ranked.find(({ state }) => state === name)!));

/** Two states and one tap. The answer fills in the way a poll in Messages does. */
export default function Guess({ old }: LiveProps) {
  const [round, setRound] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [right, setRight] = useState(0);
  const pair = PAIRS[round], best = Math.max(...pair.map(({ compositeScore }) => compositeScore));
  const end = round === PAIRS.length - 1;
  const pick = (state: string, score: number) => { if (picked) return; setPicked(state); if (score === best) setRight(count => count + 1); };
  const next = () => { setPicked(null); setRound(end ? 0 : round + 1); if (end) setRight(0); };
  const won = pair.find(({ state }) => state === picked)?.compositeScore === best;
  return (
    <div className="live-guess" data-old={old || undefined} data-told={picked ? "" : undefined}>
      {/* New buttons each round, so nothing drains back before the names change. */}
      <div key={round} className="live-guess-pair">
        {pair.map(({ state, compositeScore }) => (
          <button key={state} type="button" aria-disabled={Boolean(picked)} data-best={picked && compositeScore === best ? "" : undefined} style={{ "--share": compositeScore / 100 } as CSSProperties} onClick={() => pick(state, compositeScore)}>
            <span>{state}</span>{picked && <b>{Math.round(compositeScore)}</b>}
          </button>
        ))}
      </div>
      <p className="live-line"><span role="status">{!picked ? `${round + 1} of ${PAIRS.length}` : end ? `${right} of ${PAIRS.length} right` : won ? "Right" : "Not quite"}</span>
        <button type="button" disabled={!picked} onClick={next}>{end ? "Again" : "Next"}</button></p>
    </div>
  );
}
