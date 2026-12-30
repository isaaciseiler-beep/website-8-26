import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type Dispatch, type SetStateAction, type ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { TERMINAL } from '@/lib/agentPages.mjs';
import { SidebarStateContext, SiteChromeContext, TerminalContext } from '@/lib/siteChrome';
import { SidebarSurface, type SidebarProps } from './Sidebar';
import { SiteHeaderSurface, type SiteHeaderProps } from './SiteHeader';

type Registration<T> = { props: T };

export default function SiteChromeProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const sidebarState = useMemo<[boolean, Dispatch<SetStateAction<boolean>>]>(() => [open, setOpen], [open]);
  const { key, pathname } = useLocation();
  const [terminal, setTerminal] = useState(pathname === TERMINAL.path);
  const closeTerminal = useCallback(() => setTerminal(false), []);
  const terminalState = useMemo(() => ({ open: terminal, show: () => setTerminal(true), close: closeTerminal }), [terminal, closeTerminal]);
  // Terminal's own address opens it over the homepage. Going anywhere else puts it away.
  const here = useRef(key);
  useEffect(() => {
    if (here.current === key) return;
    here.current = key;
    setTerminal(pathname === TERMINAL.path);
  }, [key, pathname]);
  useLayoutEffect(() => {
    document.body.toggleAttribute('data-terminal-open', terminal);
    return () => document.body.removeAttribute('data-terminal-open');
  }, [terminal]);
  // A link to Terminal opens it beside the page you are on. Only a page with no pane, like Photos, follows the link to the homepage.
  useEffect(() => {
    const click = (event: MouseEvent) => {
      if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      if (!(event.target as Element).closest?.(`a[href="${TERMINAL.path}"]`) || !document.querySelector('.home-pane')) return;
      event.preventDefault();
      setTerminal(true);
      setOpen(false);
    };
    document.addEventListener('click', click, true);
    return () => document.removeEventListener('click', click, true);
  }, []);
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
    {children}
    {sidebar && <SidebarSurface {...sidebar.props} />}
    {header && <SiteHeaderSurface {...header.props} />}
  </TerminalContext.Provider></SiteChromeContext.Provider></SidebarStateContext.Provider>;
}
