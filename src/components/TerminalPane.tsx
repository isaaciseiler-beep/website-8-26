import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, X } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { ANY_AGENT, API_EXAMPLE, apps, CLAUDE_CONNECTOR, details, endpoints, files, LIMITS, MCP_URL, mcpCommands, mcpTools, skillCommands, TERMINAL } from '@/lib/agentPages.mjs';
import { isSiteOverlayOpen } from '@/lib/siteOverlay';
import CopyButton from './CopyButton';
import TerminalMark from './TerminalMark';
import './terminal-pane.css';

/** A browser never says that nothing answered a link. If the window still has focus after this long, nothing did. */
const NO_ANSWER_MS = 1600;
const INTRO = 'Ask about Isaac in the AI you already use.';
const onPhone = () => window.matchMedia?.('(hover: none) and (pointer: coarse)').matches ?? false;
const newTab = { target: '_blank', rel: 'noopener noreferrer' };

function Command({ name, text }: { name?: string; text: string }) {
  return (
    <div className="terminal-command">
      {name && <h3>{name}</h3>}
      <code>{text}</code>
      <CopyButton text={text} label={name ? `the ${name} command` : text} />
    </div>
  );
}

function Reference({ rows }: { rows: { name: string; input: string; about: string }[] }) {
  return <ul className="terminal-list">{rows.map(({ name, input, about }) => <li key={name}><code>{name}</code>{input && <> <code data-quiet="">{input}</code></>}<p>{about}</p></li>)}</ul>;
}

const bodies = {
  other: <>
    {skillCommands.map(({ id, name, command }) => <Command key={id} name={name} text={command} />)}
    <Command name="Any other agent" text={ANY_AGENT} />
  </>,
  mcp: <>
    <Command text={MCP_URL} />
    <p className="terminal-note"><a href={CLAUDE_CONNECTOR} {...newTab}>Add it to Claude</a>, or use a command.</p>
    {mcpCommands.map(({ name, command }) => <Command key={name} name={name} text={command} />)}
    <Reference rows={mcpTools} />
  </>,
  api: <>
    <Command text={API_EXAMPLE.command} />
    <pre className="terminal-response" aria-label="What it returns">{API_EXAMPLE.response}</pre>
    <p className="terminal-note">{LIMITS}</p>
    <Reference rows={endpoints} />
  </>,
  files: <ul className="terminal-list">{files.map(({ name, about }) => <li key={name}><a href={name}><code>{name}</code></a><p>{about}</p></li>)}</ul>,
};

/** Nine tiles above the chat box. Five go to an app, and four open their details in the same place. All of it is real. */
export default function TerminalPane({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { hash, pathname } = useLocation();
  const [phone] = useState(onPhone);
  const [view, setView] = useState('');
  const [note, setNote] = useState('');
  const box = useRef<HTMLElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const tiles = useRef<HTMLUListElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const from = useRef('');
  const timer = useRef(0);
  const arrived = useRef(pathname === TERMINAL.path);
  const shown = details.find(({ id }) => id === view);

  useEffect(() => () => window.clearTimeout(timer.current), []);
  // A link to /agents#mcp, #api, #files or #other arrives with that one open.
  useEffect(() => { if (pathname === TERMINAL.path && details.some(({ id }) => `#${id}` === hash)) setView(hash.slice(1)); }, [hash, pathname]);

  const show = (id: string, words = '') => {
    window.clearTimeout(timer.current);
    if (id) from.current = id;
    setNote(words);
    setView(id);
    scroller.current?.scrollTo({ top: 0 });
    // The heading says where you are now. Going back returns to the tile you came from.
    window.requestAnimationFrame(() => (id ? heading.current : tiles.current?.querySelector<HTMLElement>(`[data-id="${from.current}"]`))?.focus({ preventScroll: true }));
  };

  const live = useRef({ view, show, onClose });
  live.current = { view, show, onClose };
  useEffect(() => {
    if (!open) return;
    // After the menu has handed back the focus. Arriving by address leaves the focus alone.
    const focus = arrived.current ? 0 : window.setTimeout(() => heading.current?.focus({ preventScroll: true }), 80);
    arrived.current = false;
    const pane = box.current;
    const escape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented || isSiteOverlayOpen()) return;
      if (live.current.view) live.current.show(''); else live.current.onClose();
    };
    document.addEventListener('keydown', escape);
    return () => {
      window.clearTimeout(focus);
      window.clearTimeout(timer.current);
      document.removeEventListener('keydown', escape);
      if (pane?.contains(document.activeElement)) document.querySelector<HTMLElement>('[data-overlay-trigger="sidebar"]')?.focus({ preventScroll: true });
      // It opens on the tiles next time, once it is out of sight.
      window.setTimeout(() => { if (!document.body.hasAttribute('data-terminal-open')) { setView(''); setNote(''); } }, 450);
    };
  }, [open]);

  const go = (id: string, name: string, href: string, copy?: string) => {
    window.clearTimeout(timer.current);
    setNote('');
    if (copy) {
      navigator.clipboard?.writeText(copy).then(() => setNote(`Question copied. Paste it in ${name}.`), () => {});
      return;
    }
    if (href.startsWith('https:')) return;
    timer.current = window.setTimeout(() => {
      if (!document.hasFocus()) return;
      if (skillCommands.some(command => command.id === id)) show('other', `${name} didn’t open. Paste its command instead.`);
      else setNote(`${name} didn’t open. Is it installed here?`);
    }, NO_ANSWER_MS);
  };

  return (
    <section ref={box} className="terminal" data-open={open || undefined} aria-label={TERMINAL.label} {...(open ? {} : { inert: '' })}>
      <header>
        <h2 ref={heading} tabIndex={-1} key={view}>{shown?.name ?? TERMINAL.label}</h2>
        {shown && <button type="button" className="terminal-back" aria-label="Back" onClick={() => show('')}><ChevronLeft size={18} strokeWidth={1.75} aria-hidden="true" /></button>}
        <button type="button" className="terminal-close" aria-label="Close Terminal" onClick={onClose}><X size={18} strokeWidth={1.75} aria-hidden="true" /></button>
      </header>
      <p className="terminal-intro" role="status"><span key={note || view}>{note || (shown?.about ?? INTRO)}</span></p>
      <div className="terminal-body">
        <ul ref={tiles} className="terminal-grid" data-shown={!shown || undefined} {...(shown ? { inert: '' } : {})}>
          {apps.map(({ id, name, does, href, desktop, copy }) => {
            const face = <><TerminalMark id={id} /><span aria-hidden="true">{name}</span></>;
            return (
              <li key={id}>
                {phone && desktop
                  ? <button type="button" data-id={id} aria-label={does} onClick={() => setNote(`${name} opens on a computer.`)}>{face}</button>
                  : <a href={href} data-id={id} aria-label={does} {...(href.startsWith('https:') ? newTab : {})} onClick={() => go(id, name, href, copy)}>{face}</a>}
              </li>
            );
          })}
          {details.map(({ id, name }) => <li key={id}><button type="button" data-id={id} aria-label={name} onClick={() => show(id)}><TerminalMark id={id} /><span aria-hidden="true">{name}</span></button></li>)}
        </ul>
        <div ref={scroller} className="terminal-details" data-shown={shown ? '' : undefined} {...(shown ? {} : { inert: '' })}>
          {details.map(({ id }) => <div key={id} hidden={(view || from.current) !== id}>{bodies[id as keyof typeof bodies]}</div>)}
        </div>
      </div>
    </section>
  );
}
