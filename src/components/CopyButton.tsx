import { useEffect, useState } from "react";

/** Says what happened in the same place, then goes back. */
export default function CopyButton({ text, label }: { text: string; label: string }) {
  const [state, setState] = useState<"Copy" | "Copied" | "Couldn’t copy">("Copy");
  useEffect(() => {
    if (state === "Copy") return;
    const timer = window.setTimeout(() => setState("Copy"), 1800);
    return () => window.clearTimeout(timer);
  }, [state]);
  const copy = async () => {
    try { await navigator.clipboard.writeText(text); setState("Copied"); } catch { setState("Couldn’t copy"); }
  };
  return <button type="button" className="agent-action" onClick={copy} aria-label={state === "Copy" ? `Copy ${label}` : undefined} aria-live="polite">{state}</button>;
}
