import { type FocusEvent, lazy, Suspense, useEffect, useRef, useState } from "react";
import { Info } from "lucide-react";
import { Link, Navigate, useLocation, useSearchParams } from "react-router-dom";
import ArrowButton, { ArrowLine } from "@/components/ArrowButton";
import AskBox from "@/components/AskBox";
import Sidebar from "@/components/Sidebar";
import SiteHeader from "@/components/SiteHeader";
import { useIsMobile } from "@/hooks/use-mobile";
import { useSidebarState } from "@/lib/siteChrome";
import { showStoredPhoto, sizedPhoto } from "@/lib/photoSize";
import { bio, education, homeProjects, honors, roles, type HomeCard, type Line } from "./home/homeContent";
import "./home/home.css";

const Crate = lazy(() => import("@/components/Crate"));
const PhotoGlobe = lazy(() => import("@/components/PhotoGlobeFooter"));

/** The one-line introduction between the projects and the photos. It rests for now, and true brings it back. */
const SHOW_INTRO: boolean = false;

/** All three are there from the first moment, so whatever fits in the window is already showing. */
function Card({ card, first, onPoint }: { card: HomeCard; first: boolean; onPoint: (key: string | null) => void }) {
  return (
    <article className="home-card" data-topic={card.key}>
      <Link to={card.href} state={{ fromExplore: true }} aria-label={`${card.title}, ${card.year}`} data-picture={card.key}
        onPointerEnter={event => { if (event.pointerType !== "touch") onPoint(card.key); }} onPointerLeave={() => onPoint(null)}
        onFocus={event => { if (event.currentTarget.matches(":focus-visible")) onPoint(card.key); }} onBlur={() => onPoint(null)}>
        <img src={sizedPhoto(card.image, "card")} onError={event => showStoredPhoto(event.currentTarget, card.image)} alt="" loading="eager" decoding="async" draggable={false} style={{ objectPosition: card.focus }} {...(first ? { fetchpriority: "high" } : {})} />
        <span className="home-card-caption" aria-hidden="true"><span>{card.title}</span><span>{card.year}</span></span>
      </Link>
    </article>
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

/** One part of the résumé. Rows with a project open it. */
function Lines({ title, lines }: { title: string; lines: Line[] }) {
  return (
    <section className="home-end-part">
      <h3>{title}</h3>
      <ul className="home-resume" aria-label={title}>
        {lines.map(({ name, detail, years, href }) => {
          const row = <><span>{name}</span><span className="home-resume-role">{detail}</span><span className="home-resume-years">{years}</span></>;
          return <li key={name}>{href ? <Link to={href} state={{ fromExplore: true }}>{row}</Link> : <div>{row}</div>}</li>;
        })}
      </ul>
    </section>
  );
}

/** The ocean picture's license asks for its authors, the license, and that it was changed. All of it is always in the page, folded into one small mark. */
function GlobeCredit() {
  const [open, setOpen] = useState(false);
  return (
    <div className="home-credit" data-open={open || undefined} onKeyDown={event => { if (event.key === "Escape") setOpen(false); }}
      onPointerEnter={event => { if (event.pointerType === "mouse") setOpen(true); }} onPointerLeave={event => { if (event.pointerType === "mouse") setOpen(false); }}
      onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false); }}>
      <button type="button" aria-label="Globe image credit" aria-expanded={open} aria-controls="globe-credit" onFocus={event => { if (event.currentTarget.matches(":focus-visible")) setOpen(true); }}
        onPointerUp={event => { if (event.pointerType !== "mouse") setOpen(shown => !shown); }}><Info strokeWidth={1.5} aria-hidden="true" /></button>
      <p id="globe-credit">Globe: <a href="https://svs.gsfc.nasa.gov/4439" target="_blank" rel="noopener noreferrer">NASA</a>, Reto Stöckli and Robert Simmon, adapted, <a href="https://creativecommons.org/licenses/by-sa/3.0/" target="_blank" rel="noopener noreferrer">CC BY-SA 3.0</a></p>
    </div>
  );
}

/** Tells the résumé its own height, so one taller than the window can wait with its top in view (home.css). */
function useEndHeight() {
  const end = useRef<HTMLElement>(null);
  useEffect(() => {
    const element = end.current!;
    const observer = new ResizeObserver(() => element.style.setProperty("--end-height", `${element.offsetHeight}px`));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return end;
}

/** The résumé waits underneath the page. Tabbing into it lifts the page off first. */
const uncover = (event: FocusEvent) => {
  if (event.target.matches(":focus-visible")) window.scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" });
};

export default function HomePage() {
  const location = useLocation();
  const [params] = useSearchParams();
  const [sidebarOpen, setSidebarOpen] = useSidebarState();
  const offset = !useIsMobile() && sidebarOpen;
  const { body, topic } = useTopicInView();
  const end = useEndHeight();
  const [pointed, setPointed] = useState<string | null>(null);
  const project = homeProjects.find(card => card.key === (pointed ?? topic));
  const toggleSidebar = () => setSidebarOpen(open => !open);

  // Album links used to live on the homepage.
  if (params.has("album")) return <Navigate to={{ pathname: "/photos", search: location.search }} replace />;

  return (
    <div className="home">
      <Sidebar open={sidebarOpen} onToggle={toggleSidebar} onClose={() => setSidebarOpen(false)} showToggle={false} />
      <main className="home-page">
        <h1 className="sr-only">Isaac Seiler</h1>
        {/* The question box keeps its place beside everything, down to the last line of the résumé. */}
        <div className="home-pane" {...(offset ? { inert: "" } : {})}><div className="home-pane-inner">
          <AskBox about={project?.key} prompt={project && `Ask about ${project.ask}`} question={project?.question} />
        </div></div>
        <div ref={body} className="home-body">
          <section className="home-work" aria-label="Work">
            <div className="home-column">
              <div className="home-cards">{homeProjects.map((card, index) => <Card key={card.key} card={card} first={index === 0} onPoint={setPointed} />)}</div>
              <ArrowButton to="/work">All projects</ArrowButton>
            </div>
          </section>

          {SHOW_INTRO && <section className="home-about" aria-label="About" data-topic="about">
            <div className="home-column"><p className="home-intro"><ArrowLine to="/about">{bio[0]}</ArrowLine></p></div>
          </section>}
          <section className="home-photos" data-topic="photos" aria-labelledby="home-photos-title">
            <h2 id="home-photos-title" className="home-heading">Photos</h2>
            <div className="home-globe"><Suspense fallback={null}><PhotoGlobe whole /></Suspense></div>
            <div className="home-photos-foot">
              <ArrowButton to="/photos">Photos</ArrowButton>
              <GlobeCredit />
            </div>
          </section>

          <section id="music" className="home-music" data-topic="music" aria-labelledby="home-music-title">
            <div className="home-column">
              <h2 id="home-music-title" className="home-heading">Music</h2>
              <div className="home-crate"><Suspense fallback={null}><Crate /></Suspense></div>
            </div>
          </section>
        </div>

        <footer ref={end} className="home-end" aria-label="Résumé" onFocus={uncover}>
          <h2 className="sr-only">Résumé</h2>
          <Lines title="Experience" lines={roles} />
          <Lines title="Education" lines={education} />
          <Lines title="Honors" lines={honors} />
        </footer>
      </main>
      <SiteHeader open={sidebarOpen} onToggle={toggleSidebar} />
    </div>
  );
}
