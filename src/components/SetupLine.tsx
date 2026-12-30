import { useEffect, useState } from 'react';
import { ChevronLeft, List } from 'lucide-react';
import TerminalMark from '@/components/TerminalMark';
import type { SetupReply } from '@/lib/siteSetup';

/** Whose icon stands for a reply's link. */
const markFor = (label: string) => label.includes('Grok') ? 'grok' : label.includes('Claude') ? 'claude' : 'files';

/** The one thing to copy, and where to go next. The whole line is the button, and it says so once it is copied. */
export default function SetupLine({ setup, open, onBack }: { setup: SetupReply; /** The next steps close up once the conversation moves on. */ open: boolean; onBack?: () => void }) {
  const { copy, link } = setup;
  const [state, setState] = useState<'' | 'Copied' | 'Couldn’t copy'>('');
  useEffect(() => {
    if (!state) return;
    const timer = window.setTimeout(() => setState(''), 1400);
    return () => window.clearTimeout(timer);
  }, [state]);
  const take = async () => {
    // Someone selecting part of it by hand is copying their own way.
    if (window.getSelection()?.toString()) return;
    try { await navigator.clipboard.writeText(copy); setState('Copied'); } catch { setState('Couldn’t copy'); }
  };
  return (
    <>
      <button type="button" className="ask-copy" data-said={state ? '' : undefined} onClick={() => void take()}>
        <span className="sr-only">Copy </span><code>{copy}</code>
        <span className="ask-copy-said" aria-hidden="true">{state || 'Copied'}</span>
      </button>
      <span className="sr-only" role="status">{state}</span>
      <div className="ask-choices ask-next" data-shown={open || undefined} {...(open ? {} : { inert: '' })}><div>
        {onBack && <button type="button" aria-label="Back" onClick={onBack}><ChevronLeft size={20} strokeWidth={1.75} aria-hidden="true" /><span aria-hidden="true">Back</span></button>}
        {link && <a aria-label={link.label} href={link.href} {...(/^https?:/.test(link.href) ? { target: '_blank', rel: 'noopener noreferrer' } : {})}><TerminalMark id={markFor(link.label)} /><span aria-hidden="true">{link.label}</span></a>}
        <a aria-label="Full details" href="/agents.md" target="_blank" rel="noopener noreferrer"><List size={20} strokeWidth={1.75} aria-hidden="true" /><span aria-hidden="true">Full details</span></a>
      </div></div>
    </>
  );
}
