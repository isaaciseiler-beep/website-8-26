import { useEffect, useState } from 'react';
import type { SetupReply } from '@/lib/siteSetup';

/** The one thing to copy, and where to go next. The whole line is the button. */
export default function SetupLine({ setup, open, onBack }: { setup: SetupReply; /** The next steps close up once the conversation moves on. */ open: boolean; onBack?: () => void }) {
  const { copy, link } = setup;
  const [state, setState] = useState('Copy');
  useEffect(() => {
    if (state === 'Copy') return;
    const timer = window.setTimeout(() => setState('Copy'), 1800);
    return () => window.clearTimeout(timer);
  }, [state]);
  const take = async () => {
    // Someone selecting part of it by hand is copying their own way.
    if (window.getSelection()?.toString()) return;
    try { await navigator.clipboard.writeText(copy); setState('Copied'); } catch { setState('Couldn’t copy'); }
  };
  return (
    <>
      <button type="button" className="ask-copy" onClick={() => void take()}><code>{copy}</code><span aria-live="polite">{state}</span></button>
      <div className="ask-choices" data-shown={open || undefined} {...(open ? {} : { inert: '' })}><div>
        {link && <a href={link.href} {...(/^https?:/.test(link.href) ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>{link.label}</a>}
        <a data-quiet="" href="/agents.md" target="_blank" rel="noopener noreferrer">Full details</a>
        {onBack && <button type="button" data-quiet="" onClick={onBack}>Back</button>}
      </div></div>
    </>
  );
}
