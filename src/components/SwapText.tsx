import { type ReactNode, useEffect, useState } from "react";
import "./swap-text.css";

/** How long a choice has to hold before its name shows, so a fast run through many shows only the last one. */
const HOLD = 90;

/** One line that never moves. The name on it melts into the next, in the same place. */
export default function SwapText({ names, at, className = "" }: { names: ReactNode[]; at: number; className?: string }) {
  const [shown, setShown] = useState(at);
  useEffect(() => {
    if (at === shown) return;
    const timer = setTimeout(() => setShown(at), HOLD);
    return () => clearTimeout(timer);
  }, [at, shown]);
  return <p className={`swap-text ${className}`} aria-hidden="true">{names.map((name, index) => <span key={index} data-on={index === shown || undefined}>{name}</span>)}</p>;
}
