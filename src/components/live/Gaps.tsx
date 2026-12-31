import { type CSSProperties, useState } from "react";
import { ranked } from "@/lib/aiIndexFindings";
import type { AiIndexCriterionKey } from "@/lib/aiStateGovIndex";
import type { LiveProps } from "@/lib/live";
import Switch from "./Switch";

const PARTS: { name: string; key: AiIndexCriterionKey; has: string }[] = [
  { name: "Guidance", key: "guidance", has: "have guidance for employees" },
  { name: "Training", key: "training", has: "show employee training" },
  { name: "Plan", key: "aiPlan", has: "have an action plan" },
  { name: "Pilot", key: "enterprisePilot", has: "have an enterprise pilot" },
];
const counts = PARTS.map(({ key }) => ranked.filter(({ criteria }) => criteria[key] > 0).length);

/** Every government is one square, and the ones that have it are lit. */
export default function Gaps({ old }: LiveProps) {
  const [at, setAt] = useState(0);
  return (
    <div className="live-gaps" data-old={old || undefined}>
      <div className="live-squares" aria-hidden="true">{ranked.map(({ state }, index) => <i key={state} data-on={index < counts[at] || undefined} style={{ "--turn": index } as CSSProperties} />)}</div>
      <p className="live-line" role="status"><span>{counts[at]} of {ranked.length} {PARTS[at].has}</span></p>
      <Switch names={PARTS.map(({ name }) => name)} at={at} onPick={setAt} />
    </div>
  );
}
