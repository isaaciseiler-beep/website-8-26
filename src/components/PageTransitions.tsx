import { Suspense, startTransition, useCallback, useContext, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { useLocation, useNavigationType, type Location } from 'react-router-dom';
import { motionReduced, useMotionPreference } from '@/hooks/useMotionPreference';
import { saveNavigationPosition } from '@/lib/navigationScroll';
import { warmRoute } from '@/lib/routePreload';
import { usePushedPage } from '@/hooks/usePushedPage';
import { takeVersion, watchVersion } from '@/lib/siteVersion';
import { chatInUse, startAfresh } from './AskBox';
import { TerminalContext, useSidebarState } from '@/lib/siteChrome';
import ScrollManager from './ScrollManager';
import { coversMenu, fadeAway, fadeIn, paneChanges } from '@/lib/projectFade';
import { blend, canBlend } from '@/lib/pageChange';
import RouteLoader from './RouteLoader';
import './page-change.css';

const HOLD_MS = 700;
/** Terminal's own address shows the homepage. */
const pageAt = ({ pathname }: Location) => pathname === '/agents' ? '/' : pathname;
type Frame = { location: Location; restoring: boolean; arrival: number };

/** Retain the live page while loading, then blend it into the next one (pageChange.ts). Browsers that can't blend fade instead (projectFade.ts). */
export default function PageTransitions({ children }: { children: (location: Location) => ReactNode }) {
  const requested = useLocation();
  const navigationType = useNavigationType();
  const reduced = useMotionPreference();
  const [frame, setFrame] = useState<Frame>(() => ({ location: requested, restoring: false, arrival: 0 }));
  const current = useRef(frame);
  const serial = useRef(0);
  const scene = useRef<HTMLDivElement>(null);
  /** The arrival that fades in from nothing, and whether the chat box fades with it. On a phone the full-screen menu does the fading instead. */
  const faded = useRef({ ticket: 0, pane: false });
  const stopFade = useRef<(() => void) | null>(null);
  /** Tells the change under way that its page is in place, scrolled and all. */
  const inPlace = useRef<(() => void) | null>(null);
  useLayoutEffect(() => { current.current = frame; }, [frame]);
  // An album sits beside the menu differently from the rest of Photos, so it counts as a page of its own.
  const besidePane = useContext(TerminalContext)?.visiting ?? false;
  usePushedPage(scene, useSidebarState()[0] || besidePane, `${frame.location.pathname}?${new URLSearchParams(frame.location.search).get('album') ?? ''}`);

  const committed = useCallback((ticket: number) => {
    if (ticket !== serial.current) return;
    window.dispatchEvent(new CustomEvent('site-page-ready'));
  }, []);

  useLayoutEffect(() => { inPlace.current?.(); inPlace.current = null; }, [frame.arrival]);

  // Without blending, the new page is here, still unpainted, so it starts from nothing.
  useLayoutEffect(() => {
    if (!frame.arrival || faded.current.ticket !== frame.arrival || !scene.current) return;
    stopFade.current?.();
    stopFade.current = fadeIn(scene.current, faded.current.pane);
  }, [frame.arrival]);

  useEffect(() => { if (reduced) stopFade.current?.(); }, [reduced]);
  useLayoutEffect(() => {
    const ticket = ++serial.current;
    // A new destination takes over. If the page on screen had begun to fade, it comes back.
    stopFade.current?.();
    stopFade.current = null;
    inPlace.current?.();
    inPlace.current = null;
    document.body.removeAttribute('data-menu-leaving');
    if (requested === current.current.location) return;
    const previous = current.current.location;
    const fullMenu = window.innerWidth < 768 && document.body.hasAttribute('data-site-sidebar-open');
    if (fullMenu) window.dispatchEvent(new CustomEvent('site-sidebar-navigation'));
    const albumChanged = requested.pathname === '/photos' && new URLSearchParams(requested.search).get('album') !== new URLSearchParams(previous.search).get('album');
    // Drafts, hash sharing and query controls keep their own lifecycle.
    if (requested.pathname === previous.pathname && !albumChanged) {
      saveNavigationPosition(previous);
      setFrame(value => ({ ...value, location: requested, arrival: fullMenu ? ticket : value.arrival }));
      return;
    }
    // A newer version is out, so this page change is an ordinary full load of it. Going back is left alone, and so is a conversation.
    if (navigationType !== 'POP' && !chatInUse() && takeVersion()) {
      saveNavigationPosition(previous);
      window.location.reload();
      return;
    }
    const restoring = navigationType === 'POP' || requested.state?.restoreWork === true || requested.state?.restoreGallery === true;
    let cancelled = false;
    const album = requested.pathname === '/photos' ? new URLSearchParams(requested.search).get('album') : null;
    void Promise.all([warmRoute(requested.pathname), album && import('@/lib/albumOrder').then(({ albumReady }) => albumReady(album, requested.state?.lead)).catch(() => {})]).then(async () => {
      if (cancelled || ticket !== serial.current) return;
      const next: Frame = { location: requested, restoring, arrival: ticket };
      // Suspense retains the outgoing page until the destination commits.
      const arrive = () => {
        if (pageAt(requested) !== pageAt(current.current.location)) startAfresh();
        startTransition(() => setFrame(() => ticket === serial.current ? next : current.current));
      };
      // The next project has already glided into place (NextProject.tsx). The two pages look the same, so they simply trade.
      if (requested.state?.inPlace === true && navigationType !== 'POP') {
        saveNavigationPosition(current.current.location);
        arrive();
        return;
      }
      if (canBlend(navigationType === 'POP')) {
        const wanted = () => !cancelled && ticket === serial.current;
        await blend(() => new Promise<void>(resolve => {
          if (!wanted()) { resolve(); return; }
          saveNavigationPosition(current.current.location);
          inPlace.current = resolve;
          // The screen holds still meanwhile, so never for long.
          window.setTimeout(resolve, HOLD_MS);
          arrive();
        }), { wanted });
        return;
      }
      if (scene.current && !fullMenu && !motionReduced()) {
        const pane = paneChanges(current.current.location.pathname, requested.pathname);
        faded.current = { ticket, pane };
        // Photos fill the window, so the menu leaves with the old page instead of fading on top of them.
        document.body.toggleAttribute('data-menu-leaving', coversMenu(requested.pathname));
        const { undo, done } = fadeAway(scene.current, pane);
        stopFade.current = undo;
        await done;
        if (cancelled || ticket !== serial.current) return;
      }
      saveNavigationPosition(current.current.location);
      arrive();
    });
    return () => { cancelled = true; };
  }, [requested, navigationType]);

  useEffect(() => import.meta.env.PROD ? watchVersion() : undefined, []);
  useEffect(() => () => { serial.current++; stopFade.current?.(); document.body.removeAttribute('data-menu-leaving'); }, []);

  return <Suspense fallback={<RouteLoader />}>
    <div ref={scene} className="route-scene" data-route-path={frame.location.pathname}>
      {children(frame.location)}
      <RouteArrival frame={frame} onReady={committed} />
    </div>
  </Suspense>;
}

function RouteArrival({ frame, onReady }: { frame: Frame; onReady: (ticket: number) => void }) {
  const arrived = useCallback(() => onReady(frame.arrival), [frame.arrival, onReady]);
  return <ScrollManager sequence={frame.arrival} location={frame.location} restoring={frame.restoring} onReady={frame.arrival ? arrived : undefined} />;
}
