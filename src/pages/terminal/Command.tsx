import { useEffect, useRef, useState } from 'react';
import { retypeSteps } from '@/lib/retype';

/** However much changes, the retyping takes about this long. */
const RETYPE_MS = 420;

/** One command that edits itself into the next. Clicking anywhere on it copies the whole of it. */
export default function Command({ command, reduced }: { command: string; reduced: boolean }) {
  const [shown, setShown] = useState(command);
  const [copied, setCopied] = useState<'Copy' | 'Copied' | 'Couldn’t copy'>('Copy');
  const latest = useRef(shown);
  latest.current = shown;

  useEffect(() => {
    setCopied('Copy');
    if (reduced) { setShown(command); return; }
    // It starts from whatever is there, so turning again mid-word just changes course.
    const { total, at } = retypeSteps(latest.current, command);
    if (!total) return;
    let frame = 0;
    const began = performance.now();
    const step = (now: number) => {
      const part = Math.min(1, (now - began) / RETYPE_MS);
      setShown(at(Math.round(part * total)));
      if (part < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [command, reduced]);

  useEffect(() => {
    if (copied === 'Copy') return;
    const timer = window.setTimeout(() => setCopied('Copy'), 1800);
    return () => window.clearTimeout(timer);
  }, [copied]);
  const copy = async () => {
    try { await navigator.clipboard.writeText(command); setCopied('Copied'); } catch { setCopied('Couldn’t copy'); }
  };

  return (
    <button type="button" className="terminal-command" onClick={copy} aria-label={`Copy ${command}`}>
      <code>{shown}{shown !== command && <span className="terminal-caret" data-busy="" />}</code>
      <span className="terminal-copy" aria-live="polite">{copied}</span>
    </button>
  );
}
