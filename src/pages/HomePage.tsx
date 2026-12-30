import { Suspense, useEffect, useRef, useState } from "react";
import { lazyPart } from "@/lib/lazyPart";
import { Link, Navigate, useLocation, useSearchParams } from "react-router-dom";
import ArrowButton, { ArrowLine } from "@/components/ArrowButton";
import AskBox from "@/components/AskBox";
import PhotoRoll from "@/components/PhotoRoll";
import Sidebar from "@/components/Sidebar";
import SiteHeader from "@/components/SiteHeader";
import { useIsMobile } from "@/hooks/use-mobile";
import { useSidebarState } from "@/lib/siteChrome";
import { showStoredPhoto, sizedPhoto } from "@/lib/photoSize";
import { intro, homeProjects, type HomeCard } from "./home/homeContent";
import "./home/home.css";

const Crate = lazyPart(() => import("@/components/Crate"));

/** The one-line introduction between the projects and the photos. It rests for now, and true brings it back. */
const SHOW_INTRO: boolean = false;

/** All three are there from the first moment, so whatever fits in the window is already showing. */
function Card({ card, first, onPoint }: { card: HomeCard; first: boolean; onPoint: (key: string | null) => void }) {
  return (
    <article className="home-card" data-topic={card.key}>
      <Link className="loading-frame" to={card.href} state={{ fromExplore: true }} aria-label={`${card.title}, ${card.year}`}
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

export default function HomePage() {
  const location = useLocation();
  const [params] = useSearchParams();
  const [sidebarOpen, setSidebarOpen] = useSidebarState();
  const offset = !useIsMobile() && sidebarOpen;
  const { body, topic } = useTopicInView();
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
        {/* The question box keeps its place beside everything, down to the last line of the music. */}
        <div className="home-pane" {...(offset ? { inert: "" } : {})}><div className="home-pane-inner">
          <AskBox about={project?.key} prompt={project && `Ask about ${project.ask}`} question={project?.question} />
        </div></div>
        <div ref={body} className="home-body">
          <section className="home-work" aria-label="Work">
            <div className="home-column">
              <div className="home-cards">{homeProjects.map((card, index) => <Card key={card.key} card={card} first={index === 0} onPoint={setPointed} />)}</div>
              <ArrowButton to="/work">Projects</ArrowButton>
            </div>
          </section>

          {SHOW_INTRO && <section className="home-about" aria-label="About" data-topic="about">
            <div className="home-column"><p className="home-intro"><ArrowLine to="/about">{intro}</ArrowLine></p></div>
          </section>}
          <section className="home-photos" data-topic="photos" aria-labelledby="home-photos-title">
            <h2 id="home-photos-title" className="home-heading">Photos</h2>
            <PhotoRoll><ArrowButton to="/photos">Photos</ArrowButton></PhotoRoll>
          </section>

          <section id="music" className="home-music" data-topic="music" aria-labelledby="home-music-title">
            <div className="home-column">
              <h2 id="home-music-title" className="home-heading">Music</h2>
              <div className="home-crate"><Suspense fallback={null}><Crate /></Suspense></div>
            </div>
          </section>
        </div>
      </main>
      <SiteHeader open={sidebarOpen} onToggle={toggleSidebar} />
    </div>
  );
}
