import PageNotice from "@/components/PageNotice";
import { useMotionPreference as useReducedMotion } from "@/hooks/useMotionPreference";
import { Component, Suspense, type ErrorInfo, useEffect, type ReactNode } from "react";
import { MotionConfig } from "framer-motion";
import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import AdaptiveHome from "./components/canvas/AdaptiveHome";
import { ThemeProvider } from "@/components/ThemeProvider";
import { useScrollReveal } from "@/hooks/useScrollReveal";
import { useKeepPlace } from "@/hooks/useKeepPlace";
import RouteLoader from "@/components/RouteLoader";
import PageTransitions from "@/components/PageTransitions";
import SiteChromeProvider from "@/components/SiteChromeProvider";
import ImagePreloader from "@/components/ImagePreloader";
import SiteMetadata from "@/components/SiteMetadata";
import { lazyPart } from "@/lib/lazyPart";
import { AT_ADMIN, HAS_ADMIN } from "@/lib/adminAddress";
import { countPage } from "@/lib/visits";
import { warmRoute } from "@/lib/routePreload";
import { MOTION_DURATION, MOTION_EASE } from "@/lib/motion";

const PhotosPage = lazyPart(() => import("./pages/PhotosPage.tsx"));
const WorkPage = lazyPart(() => import("./pages/WorkPage.tsx"));
const AboutPage = lazyPart(() => import("./pages/AboutPage.tsx"));
const WritingPage = lazyPart(() => import("./pages/WritingPage.tsx"));
const PostPage = lazyPart(() => import("./pages/PostPage.tsx"));
const ProjectDetailPage = lazyPart(() => import("./pages/ProjectDetailPage.tsx"));
const AIStateGovernmentIndexPage = lazyPart(() => import("./pages/AIStateGovernmentIndexPage.tsx"));
const FulbrightMapPage = lazyPart(() => import("./pages/FulbrightMapPage.tsx"));
const SiteCardPage = lazyPart(() => import("./pages/SiteCardPage.tsx"));
const PrivacyPage = lazyPart(() => import("./pages/PrivacyPage.tsx"));
const TermsPage = lazyPart(() => import("./pages/TermsPage.tsx"));
const AdminPage = lazyPart(() => import("./pages/AdminPage.tsx"));
const NotFound = lazyPart(() => import("./pages/NotFound.tsx"));

class RouteErrorBoundary extends Component<
  { children: ReactNode; fallback: ReactNode; resetKey: string },
  { hasError: boolean }
> {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidUpdate(prevProps: { resetKey: string }) {
    if (prevProps.resetKey !== this.props.resetKey && this.state.hasError) {
      this.setState({ hasError: false });
    }
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("Route render failed", error, errorInfo);
  }

  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

const RouteFallback = () => {
  return <RouteLoader />;
};


const RouteRenderErrorFallback = ({ isMap }: { isMap: boolean }) => (
  <PageNotice title={isMap ? "The map could not load" : "This page could not load"} href={isMap ? "/photos" : "/work"} action={isMap ? "Browse photographs" : "Explore the work"} onRetry={() => window.location.reload()}>
    Something interrupted loading. You can try again or continue exploring.
  </PageNotice>
);

const AnimatedRoutes = () => {
  const location = useLocation();

  const renderRoutes = (presented: typeof location) => (
    <RouteErrorBoundary
      resetKey={presented.pathname}
      fallback={<RouteRenderErrorFallback isMap={presented.pathname === "/fulbrightmap"} />}
    >
        <Routes location={presented}>
          <Route path="/" element={<AdaptiveHome />} />
          {/* The homepage, with Terminal open in its pane (SiteChromeProvider). */}
          <Route path="/agents" element={<AdaptiveHome />} />
          <Route path="/photos" element={<PhotosPage />} />
          <Route path="/photos/locations" element={<Navigate to={{ pathname: "/photos", search: location.search }} replace />} />
          <Route path="/photos/map" element={<Navigate to="/photos" replace />} />
          <Route path="/photos/music" element={<Navigate to="/" replace />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/work" element={<WorkPage />} />
          <Route path="/writing" element={<WritingPage />} />
          <Route path="/writing/:slug" element={<PostPage />} />
          {HAS_ADMIN && <Route path="/admin" element={<AdminPage />} />}
          <Route path="/site-card" element={<SiteCardPage />} />
          <Route path="/privacy" element={<PrivacyPage />} />
          <Route path="/terms" element={<TermsPage />} />
          <Route path="/projects" element={<Navigate to="/work" replace />} />
          <Route path="/projects/artificial-intelligence-in-state-government-index" element={<AIStateGovernmentIndexPage />} />
          <Route path="/projects/:id" element={<ProjectDetailPage />} />
          <Route path="/credentials" element={<Navigate to="/about" replace />} />
          <Route path="/experience" element={<Navigate to="/about" replace />} />
          <Route path="/latest" element={<Navigate to="/work" replace />} />
          <Route path="/latest/:slug" element={<Navigate to="/work" replace />} />
          <Route path="/fulbrightmap" element={<FulbrightMapPage />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
    </RouteErrorBoundary>
  );

  return <PageTransitions>{renderRoutes}</PageTransitions>;
};

const VisitCount = () => {
  const { pathname } = useLocation();
  useEffect(() => countPage(pathname), [pathname]);
  return null;
};

const AppShell = () => {
  useScrollReveal();
  useKeepPlace();
  useEffect(() => {
    const warm = (event: Event) => {
      const anchor = event.target instanceof Element ? event.target.closest('a[href]') as HTMLAnchorElement | null : null;
      if (anchor?.origin === window.location.origin) warmRoute(anchor.pathname);
    };
    document.addEventListener('pointerover', warm, { passive: true });
    document.addEventListener('focusin', warm);
    return () => { document.removeEventListener('pointerover', warm); document.removeEventListener('focusin', warm); };
  }, []);
  return (
    <BrowserRouter>
      <SiteMetadata />
      <VisitCount />
      <ImagePreloader />
      <SiteChromeProvider><AnimatedRoutes /></SiteChromeProvider>
    </BrowserRouter>
  );
};

/** All there is at admin.seiler.page: no menu, no chat, and nothing counted. */
const AdminShell = () => <BrowserRouter><Suspense fallback={null}><AdminPage /></Suspense></BrowserRouter>;

const App = () => {
  const reduced = useReducedMotion();
  return (
  <MotionConfig
    reducedMotion={reduced ? "always" : "never"}
    transition={{ type: "tween", duration: MOTION_DURATION.base, ease: MOTION_EASE }}
  >
    <ThemeProvider>
      {AT_ADMIN ? <AdminShell /> : <AppShell />}
    </ThemeProvider>
  </MotionConfig>
);
};

export default App;
