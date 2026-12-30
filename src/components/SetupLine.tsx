import { useEffect, useState } from 'react';
import { Check, Copy } from 'lucide-react';
import type { SetupReply } from '@/lib/siteSetup';

/** The one thing to copy, and where to go next. The whole line is the button. */
export default function SetupLine({ setup, open, onBack }: { setup: SetupReply; /** The next steps close up once the conversation moves on. */ open: boolean; onBack?: () => void }) {
  const { copy, link } = setup;
  const [state, setState] = useState<'' | 'Copied' | 'Couldn’t copy'>('');
  useEffect(() => {
    if (!state) return;
    const timer = window.setTimeout(() => setState(''), 1600);
    return () => window.clearTimeout(timer);
  }, [state]);
  const take = async () => {
    // Someone selecting part of it by hand is copying their own way.
    if (window.getSelection()?.toString()) return;
    try { await navigator.clipboard.writeText(copy); setState('Copied'); } catch { setState('Couldn’t copy'); }
  };
  return (
    <>
      <button type="button" className="ask-copy" data-state={state === 'Copied' ? 'copied' : undefined} onClick={() => void take()}>
        <span className="sr-only">Copy </span><code>{copy}</code>
        {state === 'Couldn’t copy' ? <span>{state}</span> : <span className="ask-copy-icon" aria-hidden="true"><Copy size={16} strokeWidth={1.75} /><Check size={16} strokeWidth={2} /></span>}
      </button>
      <span className="sr-only" role="status">{state}</span>
      <div className="ask-choices" data-shown={open || undefined} {...(open ? {} : { inert: '' })}><div>
        {link && <a data-quiet="" href={link.href} {...(/^https?:/.test(link.href) ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>{link.label}</a>}
        <a data-quiet="" href="/agents.md" target="_blank" rel="noopener noreferrer">Full details</a>
        {onBack && <button type="button" data-quiet="" onClick={onBack}>Back</button>}
      </div></div>
    </>
  );
}
