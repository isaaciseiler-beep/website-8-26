import type { CSSProperties } from "react";

/** A few choices in one shape, and the lighter grey slides between them. */
export default function Switch({ names, at, onPick }: { names: string[]; at: number; onPick: (at: number) => void }) {
  return (
    <div className="live-switch" role="group" aria-label="Show" style={{ "--of": names.length, "--at": at } as CSSProperties}>
      {names.map((name, index) => <button key={name} type="button" aria-pressed={index === at} onClick={() => onPick(index)}>{name}</button>)}
    </div>
  );
}
