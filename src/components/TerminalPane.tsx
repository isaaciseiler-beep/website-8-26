import { type FocusEvent, type PointerEvent, useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { apps, details, TERMINAL } from '@/lib/agentPages.mjs';
import { isSiteOverlayOpen } from '@/lib/siteOverlay';
import TerminalMark from './TerminalMark';
import { phoneLayout } from '@/hooks/usePhoneLayout';
import './terminal-pane.css';

/** A browser never says that nothing answered a link. If the window still has focus after this long, nothing did. */
const NO_ANSWER_MS = 1600;
const onPhone = () => window.matchMedia?.('(hover: none) and (pointer: coarse)').matches ?? false;

/** A tile's name, inside it. Only a phone shows it, because nothing can point at a tile there. */
const Name = ({ children }: { children: string }) => <span className="terminal-name" aria-hidden="true">{children}</span>;

/** Seven tiles between the header and the chat box: three apps, then four that the chat answers. */
export default function TerminalPane({ open, onClose, onPick }: { open: boolean; onClose: () => void; onPick: (id: string) => void }) {
  const { hash, pathname } = useLocation();
  const [phone] = useState(onPhone);
  const [note, setNote] = useState('');
  /** The tile under the pointer or the keyboard. Its name shows under the tiles, on the left. */
  const [named, setNamed] = useState('');
  const box = useRef<HTMLElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const timer = useRef(0);
  const arrived = useRef(pathname === TERMINAL.path);
  const live = useRef({ onClose, onPick });
  live.current = { onClose, onPick };

  // A link to /agents#mcp, #api, #files or #other arrives with that one answered.
  useEffect(() => { if (pathname === TERMINAL.path && details.some(({ id }) => `#${id}` === hash)) live.current.onPick(hash.slice(1)); }, [hash, pathname]);

  useEffect(() => {
    if (!open) return;
    setNote('');
    setNamed('');
    // After the menu has handed back the focus. Arriving by address leaves the focus alone.
    const focus = arrived.current ? 0 : window.setTimeout(() => title.current?.focus({ preventScroll: true }), 80);
    arrived.current = false;
    const pane = box.current;
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !event.defaultPrevented && !isSiteOverlayOpen()) live.current.onClose();
    };
    // Anywhere empty in the pane puts it away. On a phone it has the whole screen, and an X.
    const outside = ({ clientX, target }: MouseEvent) => {
      if (phoneLayout()) return;
      const area = pane?.closest('.home-pane')?.getBoundingClientRect();
      if (area && clientX >= area.left && clientX <= area.right && !(target as Element).closest('a, button, input, textarea, nav, .terminal-block, .ask-box-card')) live.current.onClose();
    };
    document.addEventListener('keydown', escape);
    document.addEventListener('click', outside);
    return () => {
      window.clearTimeout(focus);
      window.clearTimeout(timer.current);
      document.removeEventListener('keydown', escape);
      document.removeEventListener('click', outside);
      if (pane?.contains(document.activeElement)) document.querySelector<HTMLElement>('[data-overlay-trigger="sidebar"]')?.focus({ preventScroll: true });
    };
  }, [open]);

  const listen = (name: string) => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => { if (document.hasFocus()) setNote(`${name} didn’t open. Is it installed?`); }, NO_ANSWER_MS);
  };
  const point = (name: string) => ({
    onPointerEnter: (event: PointerEvent) => { if (event.pointerType !== 'touch') { setNote(''); setNamed(name); } },
    onFocus: (event: FocusEvent) => { if (event.currentTarget.matches(':focus-visible')) { setNote(''); setNamed(name); } },
    onBlur: () => setNamed(''),
  });

  return (
    <section ref={box} className="terminal" data-open={open || undefined} aria-label={TERMINAL.label} {...(open ? {} : { inert: '' })}>
      <div className="terminal-block">
        <header>
          <h2 ref={title} tabIndex={-1} className="sr-only">{TERMINAL.label}</h2>
          <p aria-hidden="true">{[...apps, ...details].map(({ id, name }) => <span key={id} data-on={!note && named === name || undefined}>{name}</span>)}{note && <span data-on="" key={note}>{note}</span>}</p>
          {/* For the keyboard and screen readers. It shows only while it has the focus. */}
          {!phoneLayout() && <button type="button" aria-label="Close Terminal" onClick={onClose}>Close</button>}
        </header>
        <ul onPointerLeave={() => setNamed('')}>
          {apps.map(({ id, name, short, does, href, desktop }) => (
            <li key={id}>
              {phone && desktop
                ? <button type="button" aria-label={does} onClick={() => setNote(`${name} opens on a computer`)}><TerminalMark id={id} /><Name>{short ?? name}</Name></button>
                : <a href={href} aria-label={does} {...point(name)} {...(href.startsWith('https:') ? { target: '_blank', rel: 'noopener noreferrer' } : { onClick: () => listen(name) })}><TerminalMark id={id} /><Name>{short ?? name}</Name></a>}
            </li>
          ))}
          {details.map(({ id, name }) => <li key={id}><button type="button" aria-label={name} {...point(name)} onClick={() => onPick(id)}><TerminalMark id={id} /><Name>{name}</Name></button></li>)}
        </ul>
      </div>
      <p className="sr-only" role="status">{note}</p>
    </section>
  );
}
