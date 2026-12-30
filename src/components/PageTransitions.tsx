import { useContext, Suspense, startTransition, useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { useLocation, useNavigationType, type Location } from 'react-router-dom';
import { motionReduced, useMotionPreference } from '@/hooks/useMotionPreference';
import { saveNavigationPosition } from '@/lib/navigationScroll';
import { RouteNavigationContext } from '@/lib/routeNavigation';
import { warmRoute } from '@/lib/routePreload';
import { usePushedPage } from '@/hooks/usePushedPage';
import { TerminalContext, useSidebarState } from '@/lib/siteChrome';
import { MOTION_DURATION, MOTION_EASE_NAVIGATION } from '@/lib/motion';
import ScrollManager from './ScrollManager';
import { fadeAway, fadeIn, touchesProject } from '@/lib/projectFade';
import RouteLoader from './RouteLoader';

type Frame = { location: Location; restoring: boolean; arrival: number };

/** Retain the live page while loading; navigation chrome keeps folding independently. */
export default function PageTransitions({ children }: { children: (location: Location) => ReactNode }) {
  const requested = useLocation();
  const navigationType = useNavigationType();
  const reduced = useMotionPreference();
  const [frame, setFrame] = useState<Frame>(() => ({ location: requested, restoring: false, arrival: 0 }));
  const current = useRef(frame);
  const serial = useRef(0);
  const scene = useRef<HTMLDivElement>(null);
  const animation = useRef<Animation | null>(null);
  /** The arrival that fades in from nothing: into or out of a project, or between Photos and an album. */
  const faded = useRef(0);
  const stopFade = useRef<(() => void) | null>(null);
  useLayoutEffect(() => { current.current = frame; }, [frame]);
  // An album sits beside the menu differently from the rest of Photos, so it counts as a page of its own.
  const besidePane = useContext(TerminalContext)?.visiting ?? false;
  usePushedPage(scene, useSidebarState()[0] || besidePane, `${frame.location.pathname}?${new URLSearchParams(frame.location.search).get('album') ?? ''}`);

  const committed = useCallback((ticket: number) => {
    if (ticket !== serial.current) return;
    window.dispatchEvent(new CustomEvent('site-page-ready'));
    if (motionReduced() || !scene.current?.animate) return;
    animation.current?.cancel();
    // Those arrivals have a fade of their own, below.
    if (faded.current === ticket) return;
    animation.current = scene.current.animate([{ opacity: 0.72 }, { opacity: 1 }], {
      duration: MOTION_DURATION.panel * 1000,
      easing: `cubic-bezier(${MOTION_EASE_NAVIGATION.join(',')})`,
    });
  }, []);

  // The new page is here, still unpainted, so it starts from nothing.
  useLayoutEffect(() => {
    if (!frame.arrival || faded.current !== frame.arrival || !scene.current) return;
    stopFade.current?.();
    stopFade.current = fadeIn(scene.current);
  }, [frame.arrival]);

  useEffect(() => { if (reduced) { animation.current?.cancel(); stopFade.current?.(); } }, [reduced]);
  useLayoutEffect(() => {
    const ticket = ++serial.current;
    animation.current?.cancel();
    // A new destination takes over. If the page on screen had begun to fade, it comes back.
    stopFade.current?.();
    stopFade.current = null;
    if (requested === current.current.location) return;
    const previous = current.current.location;
    const fullMenu = window.innerWidth < 768 && document.body.hasAttribute('data-site-sidebar-open');
    if (fullMenu) window.dispatchEvent(new CustomEvent('site-sidebar-navigation'));
    const albumChanged = requested.pathname === '/photos' && new URLSearchParams(requested.search).get('album') !== new URLSearchParams(previous.search).get('album');
    const betweenAlbums = albumChanged && previous.pathname === '/photos';
    // Drafts, hash sharing and query controls keep their own lifecycle.
    if (requested.pathname === previous.pathname && !albumChanged) {
      saveNavigationPosition(previous);
      setFrame(value => ({ ...value, location: requested, arrival: fullMenu ? ticket : value.arrival }));
      return;
    }
    const restoring = navigationType === 'POP' || requested.state?.restoreWork === true || requested.state?.restoreGallery === true;
    let cancelled = false;
    const album = requested.pathname === '/photos' ? new URLSearchParams(requested.search).get('album') : null;
    void Promise.all([warmRoute(requested.pathname), album && import('@/lib/albumOrder').then(({ albumReady }) => albumReady(album, requested.state?.lead)).catch(() => {})]).then(async () => {
      if (cancelled || ticket !== serial.current) return;
      if (scene.current && !fullMenu && !motionReduced() && (betweenAlbums || touchesProject(current.current.location.pathname, requested.pathname))) {
        faded.current = ticket;
        const { undo, done } = fadeAway(scene.current);
        stopFade.current = undo;
        await done;
        if (cancelled || ticket !== serial.current) return;
      }
      saveNavigationPosition(current.current.location);
      const next: Frame = { location: requested, restoring, arrival: ticket };
      // Suspense retains the outgoing page until the destination commits. No
      // viewport snapshot can freeze the sidebar or cover its closing motion.
      startTransition(() => setFrame(() => ticket === serial.current ? next : current.current));
    });
    return () => { cancelled = true; };
  }, [requested, navigationType]);

  useEffect(() => () => { serial.current++; animation.current?.cancel(); stopFade.current?.(); }, []);

  return <RouteNavigationContext.Provider value={{ key: frame.location.key, restoring: frame.restoring }}>
    <Suspense fallback={<RouteLoader />}>
      <div ref={scene} className="route-scene" data-route-path={frame.location.pathname}>
        {children(frame.location)}
        <RouteArrival frame={frame} onReady={committed} />
      </div>
    </Suspense>
  </RouteNavigationContext.Provider>;
}

function RouteArrival({ frame, onReady }: { frame: Frame; onReady: (ticket: number) => void }) {
  const arrived = useCallback(() => onReady(frame.arrival), [frame.arrival, onReady]);
  return <ScrollManager sequence={frame.arrival} location={frame.location} restoring={frame.restoring} onReady={frame.arrival ? arrived : undefined} />;
}
