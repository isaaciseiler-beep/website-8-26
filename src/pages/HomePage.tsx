import { type FocusEvent, lazy, Suspense, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, ArrowUpRight, Plus } from "lucide-react";
import { Link, Navigate, useLocation, useSearchParams } from "react-router-dom";
import AskBox from "@/components/AskBox";
import Sidebar from "@/components/Sidebar";
import SiteHeader from "@/components/SiteHeader";
import { useIsMobile } from "@/hooks/use-mobile";
import { useMotionPreference, useNavigationMotion } from "@/hooks/useMotionPreference";
import { MOTION_DURATION, MOTION_EASE } from "@/lib/motion";
import { musicAlbums } from "@/lib/musicAlbums";
import { CONTACT_MAILTO } from "@/lib/site";
import { albums } from "@/lib/photoAlbums";
import { useSidebarState } from "@/lib/siteChrome";
import { bio, footerLinks, homeProjects, honors, leadRoles, otherRoles, type HomeCard, type Line } from "./home/homeContent";
import "./home/home.css";

const Crate = lazy(() => import("@/components/Crate"));
const PhotoGlobe = lazy(() => import("@/components/PhotoGlobeFooter"));

function Card({ card, eager, onPoint }: { card: HomeCard; eager: boolean; onPoint: (key: string | null) => void }) {
  const reduced = useMotionPreference();
  return (
    <motion.article className="home-card" data-topic={card.key} initial={reduced || eager ? false : { opacity: 0 }} whileInView={{ opacity: 1 }}
      viewport={{ once: true, margin: "0px 0px -8% 0px" }} transition={{ duration: reduced ? 0 : MOTION_DURATION.reveal * 1.6, ease: MOTION_EASE }}>
      <Link to={card.href} state={{ fromExplore: true }} aria-label={`${card.title}, ${card.year}`} data-picture={card.key}
        onPointerEnter={event => { if (event.pointerType !== "touch") onPoint(card.key); }} onPointerLeave={() => onPoint(null)}
        onFocus={event => { if (event.currentTarget.matches(":focus-visible")) onPoint(card.key); }} onBlur={() => onPoint(null)}>
        <img src={card.image} alt="" loading={eager ? "eager" : "lazy"} decoding="async" draggable={false} style={{ objectPosition: card.focus }} />
        <span className="home-card-caption" aria-hidden="true"><span>{card.title}</span><span>{card.year}</span></span>
      </Link>
    </motion.article>
  );
}

/** Follows the part of the page that crosses the middle of the window. */
function useTopicInView() {
  const body = useRef<HTMLDivElement>(null);
  const [topic, setTopic] = useState(homeProjects[0].key);
  useEffect(() => {
    const observer = new IntersectionObserver(entries => {
      const entered = entries.filter(entry => entry.isIntersecting).at(-1);
      if (entered) setTopic((entered.target as HTMLElement).dataset.topic!);
    }, { rootMargin: "-50% 0px -50% 0px" });
    body.current?.querySelectorAll("[data-topic]").forEach(element => observer.observe(element));
    return () => observer.disconnect();
  }, []);
  return { body, topic };
}

/** One list in the résumé. Rows with a project open it. */
function Lines({ lines, className, label }: { lines: Line[]; className: string; label: string }) {
  return (
    <ul className={className} aria-label={label}>
      {lines.map(({ name, detail, years, href }) => {
        const row = <><span className="home-resume-place">{name}</span>{detail && <span className="home-resume-role">{detail}</span>}{years && <span className="home-resume-years">{years}</span>}</>;
        return <li key={name}>{href ? <Link to={href} state={{ fromExplore: true }}>{row}</Link> : <div>{row}</div>}</li>;
      })}
    </ul>
  );
}

/** The line above the question box: what is beside it right now. */
function Beside({ title, detail }: { title: string; detail: string }) {
  const reduced = useMotionPreference();
  return (
    <div className="home-beside" aria-hidden="true">
      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={title} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6, transition: { duration: reduced ? 0 : MOTION_DURATION.exit } }}
          transition={{ duration: reduced ? 0 : MOTION_DURATION.reveal, ease: MOTION_EASE }}>
          <p>{title}</p>
          <p>{detail}</p>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

/** The résumé waits underneath the page. Tabbing into it lifts the page off first. */
const uncover = (event: FocusEvent) => {
  if (event.target.matches(":focus-visible")) window.scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" });
};

export default function HomePage() {
  const location = useLocation();
  const [params] = useSearchParams();
  const [sidebarOpen, setSidebarOpen] = useSidebarState();
  const navigationMotion = useNavigationMotion(sidebarOpen);
  const offset = !useIsMobile() && sidebarOpen;
  const { body, topic } = useTopicInView();
  const [pointed, setPointed] = useState<string | null>(null);
  const [record, setRecord] = useState(0);
  const project = homeProjects.find(card => card.key === (pointed ?? topic));
  const beside = project ? { title: project.title, detail: project.year }
    : topic === "music" ? { title: musicAlbums[record].album, detail: musicAlbums[record].artist }
      : topic === "about" ? { title: "About", detail: "Seattle, WA" }
        : { title: "Photos", detail: `${albums.length} albums` };
  const toggleSidebar = () => setSidebarOpen(open => !open);

  // Album links used to live on the homepage.
  if (params.has("album")) return <Navigate to={{ pathname: "/photos", search: location.search }} replace />;

  return (
    <div className="home">
      <Sidebar open={sidebarOpen} onToggle={toggleSidebar} onClose={() => setSidebarOpen(false)} showToggle={false} />
      <motion.main className="home-page" initial={false} animate={{ marginLeft: offset ? 200 : 0 }} transition={navigationMotion}>
        <h1 className="sr-only">Isaac Seiler</h1>
        <div ref={body} className="home-body">
          {/* The question box stays beside everything, then leaves as the résumé is uncovered. */}
          <div className="home-pane"><div className="home-pane-inner">
            <Beside {...beside} />
            <AskBox about={project?.key} prompt={project && `Ask about ${project.ask}`} />
          </div></div>

          <section className="home-work" aria-label="Work">
            <div className="home-column">
              {homeProjects.map((card, index) => <Card key={card.key} card={card} eager={index === 0} onPoint={setPointed} />)}
              <Link className="home-note home-more" to="/work">All projects<ArrowRight aria-hidden="true" strokeWidth={1.5} /></Link>
            </div>
          </section>

          <section className="home-about" aria-labelledby="home-about-title" data-topic="about">
            <div className="home-column">
              <h2 id="home-about-title" className="home-heading">About</h2>
              <div className="home-bio">
                {bio.map(paragraph => {
                  const [before, after] = paragraph.split("Summation");
                  return <p key={paragraph}>{before}{after !== undefined && <><a href="https://www.summation.com/" target="_blank" rel="noopener noreferrer">Summation</a>{after}</>}</p>;
                })}
              </div>
            </div>
          </section>
          <section className="home-photos" data-topic="photos" aria-labelledby="home-photos-title">
            <h2 id="home-photos-title" className="home-heading">Photos</h2>
            <div className="home-globe"><Suspense fallback={null}><PhotoGlobe whole /></Suspense></div>
            <Link className="home-note home-more" to="/photos">All albums<ArrowRight aria-hidden="true" strokeWidth={1.5} /></Link>
          </section>

          <section className="home-music" data-topic="music" aria-labelledby="home-music-title">
            <div className="home-column">
              <h2 id="home-music-title" className="home-heading">Music</h2>
              <div className="home-crate"><Suspense fallback={null}><Crate inline onFront={setRecord} /></Suspense></div>
            </div>
          </section>
        </div>

        <footer className="home-end" aria-label="Résumé and contact" onFocus={uncover}>
          <h2 className="sr-only">Résumé</h2>
          <Lines className="home-lead" label="Experience" lines={leadRoles} />
          <div className="home-end-split">
            <section><h3>Education and honors</h3><Lines className="home-resume" label="Education and honors" lines={honors} /></section>
            <section><h3>Also</h3><Lines className="home-resume" label="More experience" lines={otherRoles} /></section>
          </div>
          <div className="home-end-split home-end-contact">
            <a className="home-email" href={CONTACT_MAILTO}>Say hello<ArrowUpRight aria-hidden="true" strokeWidth={1.5} /></a>
            <div>
              <nav className="home-end-links" aria-label="Elsewhere">
                {footerLinks.map(({ label, href }) => <a key={label} href={href} target="_blank" rel="noopener noreferrer">{label}</a>)}
              </nav>
              <details className="home-credits" onToggle={event => { if (event.currentTarget.open) event.currentTarget.lastElementChild?.scrollIntoView({ block: "nearest" }); }}>
                <summary>Globe credits<Plus aria-hidden="true" strokeWidth={1.5} /></summary>
                <p>
                  <a href="https://svs.gsfc.nasa.gov/4439" target="_blank" rel="noopener noreferrer">NASA’s Scientific Visualization Studio</a> and Blue Marble by Reto Stöckli and Robert Simmon, adapted, <a href="https://creativecommons.org/licenses/by-sa/3.0/" target="_blank" rel="noopener noreferrer">CC BY-SA 3.0</a>.
                </p>
              </details>
            </div>
          </div>
        </footer>
      </motion.main>
      <SiteHeader open={sidebarOpen} onToggle={toggleSidebar} />
    </div>
  );
}
