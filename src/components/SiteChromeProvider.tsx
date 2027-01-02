import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type Dispatch, type SetStateAction, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { useLocation } from 'react-router-dom';
import { TERMINAL } from '@/lib/agentPages.mjs';
import { SidebarStateContext, SiteChromeContext, TerminalContext } from '@/lib/siteChrome';
import { isSiteOverlayOpen } from '@/lib/siteOverlay';
import '@/pages/home/home.css';
import './visiting-pane.css';
import AskBox from './AskBox';
import { phoneLayout } from '@/hooks/usePhoneLayout';
import { MENU_SLIDE } from '@/lib/motion';
import { SidebarSurface, type SidebarProps } from './Sidebar';
import { SiteHeaderSurface, type SiteHeaderProps } from './SiteHeader';

type Registration<T> = { props: T };
/** How long the chat takes to be all the way out on a phone. Elsewhere a pane leaves as the menu does. */
const OUT_MS = 700;

export default function SiteChromeProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const sidebarState = useMemo<[boolean, Dispatch<SetStateAction<boolean>>]>(() => [open, setOpen], [open]);
  const { key, pathname } = useLocation();
  const [terminal, setTerminal] = useState(pathname === TERMINAL.path);
  /** A pane for a page that has none, like Photos. It is `here`, giving way to the `menu`, or `leaving`. */
  const [visiting, setVisiting] = useState<'here' | 'menu' | 'leaving' | null>(null);
  const beside = visiting === 'here' || visiting === 'menu';
  const dismiss = useCallback(() => { setTerminal(false); setVisiting(now => now ? 'leaving' : null); }, []);
  const terminalState = useMemo(() => ({ open: terminal, visiting: beside, show: () => setTerminal(true), close: () => setTerminal(false), dismiss }), [terminal, beside, dismiss]);
  // Terminal's own address opens it over the homepage. Going anywhere else puts it away.
  const here = useRef(key);
  useEffect(() => {
    if (here.current === key) return;
    here.current = key;
    setTerminal(pathname === TERMINAL.path);
    setVisiting(now => now ? 'leaving' : null);
  }, [key, pathname]);
  useLayoutEffect(() => {
    document.body.toggleAttribute('data-terminal-open', terminal);
    return () => document.body.removeAttribute('data-terminal-open');
  }, [terminal]);
  // A link to Terminal opens it beside the page you are on. A page with no pane, like Photos, gets one for as long as it is needed.
  useEffect(() => {
    const click = (event: MouseEvent) => {
      if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      if (!(event.target as Element).closest?.(`a[href="${TERMINAL.path}"]`)) return;
      event.preventDefault();
      if (!document.querySelector('.home-pane:not(.visiting *)')) {
        // It has to be there, still hidden under the menu, before the two can trade places.
        flushSync(() => setVisiting('here'));
        document.querySelector<HTMLElement>('.visiting')?.getBoundingClientRect();
      }
      setTerminal(true);
      setOpen(false);
    };
    document.addEventListener('click', click, true);
    return () => document.removeEventListener('click', click, true);
  }, []);
  // Opening the menu takes its place. Only the moment of opening counts, since the pane also arrives while the menu is still out.
  const pane = useRef(visiting);
  pane.current = visiting;
  useEffect(() => { if (open && pane.current === 'here') { setTerminal(false); setVisiting('menu'); } }, [open]);
  useEffect(() => {
    if (!visiting) return;
    if (visiting === 'menu' && !open) { setVisiting(null); return; }
    if (visiting !== 'here') {
      const timer = window.setTimeout(() => setVisiting(null), phoneLayout() && visiting === 'leaving' ? OUT_MS : MENU_SLIDE.duration);
      return () => window.clearTimeout(timer);
    }
    if (terminal) return;
    // With a conversation in it, the same things put it away as put Terminal away.
    const escape = (event: KeyboardEvent) => { if (event.key === 'Escape' && !event.defaultPrevented && !isSiteOverlayOpen()) dismiss(); };
    const outside = ({ clientX, target }: MouseEvent) => {
      if (phoneLayout()) return;
      const area = document.querySelector('.visiting .home-pane')?.getBoundingClientRect();
      if (area && clientX <= area.right && !window.getSelection()?.toString() && !(target as Element).closest('a, button, input, textarea, nav, .ask-row, .ask-box-card')) dismiss();
    };
    document.addEventListener('keydown', escape);
    // Not the click that sent it here.
    const timer = window.setTimeout(() => document.addEventListener('click', outside));
    return () => { window.clearTimeout(timer); document.removeEventListener('keydown', escape); document.removeEventListener('click', outside); };
  }, [visiting, open, terminal, dismiss]);
  const [sidebar, setSidebar] = useState<Registration<SidebarProps> | null>(null);
  const [header, setHeader] = useState<Registration<SiteHeaderProps> | null>(null);
  const registry = useMemo(() => {
    const register = <T,>(set: Dispatch<SetStateAction<Registration<T> | null>>) => (props: T) => {
      const registration = { props };
      set(registration);
      return () => {
        // A destination registers in the same commit that the old page leaves.
        // Never remove its chrome while cleaning up the previous registration.
        queueMicrotask(() => set(current => current === registration ? null : current));
      };
    };
    return { sidebar: register(setSidebar), header: register(setHeader) };
  }, []);

  return <SidebarStateContext.Provider value={sidebarState}><SiteChromeContext.Provider value={registry}><TerminalContext.Provider value={terminalState}>
    {sidebar && <SidebarSurface {...sidebar.props} />}
    {children}
    {visiting && <div className="home visiting" data-leaving={visiting === 'leaving' || undefined} {...(visiting === 'here' ? {} : { inert: '' })}>
      <div className="home-page"><div className="home-pane"><div className="home-pane-inner"><AskBox /></div></div></div>
    </div>}
    {header && <SiteHeaderSurface {...header.props} />}
  </TerminalContext.Provider></SiteChromeContext.Provider></SidebarStateContext.Provider>;
}
