import { type FocusEvent, lazy, Suspense, useEffect, useRef, useState } from "react";
import { Plus } from "lucide-react";
import { Link, Navigate, useLocation, useSearchParams } from "react-router-dom";
import ArrowButton from "@/components/ArrowButton";
import AskBox from "@/components/AskBox";
import Sidebar from "@/components/Sidebar";
import SiteHeader from "@/components/SiteHeader";
import { useIsMobile } from "@/hooks/use-mobile";
import { useSidebarState } from "@/lib/siteChrome";
import { showStoredPhoto, sizedPhoto } from "@/lib/photoSize";
import { profilePhotoAt, profilePhotoUrl } from "@/lib/tileImages";
import { bio, education, footerLinks, homeProjects, honors, roles, type HomeCard, type Line } from "./home/homeContent";
import "./home/home.css";

const Crate = lazy(() => import("@/components/Crate"));
const PhotoGlobe = lazy(() => import("@/components/PhotoGlobeFooter"));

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
        <div ref={body} className="home-body">
          {/* The question box stays beside everything, then leaves as the résumé is uncovered. */}
          <div className="home-pane" {...(offset ? { inert: "" } : {})}><div className="home-pane-inner">
            <AskBox about={project?.key} prompt={project && `Ask about ${project.ask}`} />
          </div></div>

          <section className="home-work" aria-label="Work">
            <div className="home-column">
              <div className="home-cards">{homeProjects.map((card, index) => <Card key={card.key} card={card} first={index === 0} onPoint={setPointed} />)}</div>
              <ArrowButton to="/work">All projects</ArrowButton>
            </div>
          </section>

          <section className="home-about" aria-labelledby="home-about-title" data-topic="about">
            <div className="home-column">
              <h2 id="home-about-title" className="home-heading">About</h2>
              <div className="home-bio">
                <img src={profilePhotoAt(1080)} srcSet={`${profilePhotoAt(640)} 640w, ${profilePhotoAt(1080)} 1080w`} sizes="(max-width: 767px) 92vw, 24vw"
                  onError={event => { const image = event.currentTarget; if (image.srcset) { image.srcset = ""; image.src = profilePhotoUrl; } }} alt="Isaac Seiler on a street at night, smiling" width={3888} height={3888} loading="lazy" decoding="async" draggable={false} />
                <div className="home-bio-text">
                {bio.map(paragraph => {
                  const [before, after] = paragraph.split("Summation");
                  return <p key={paragraph}>{before}{after !== undefined && <><a href="https://www.summation.com/" target="_blank" rel="noopener noreferrer">Summation</a>{after}</>}</p>;
                })}
                </div>
              </div>
            </div>
          </section>
          <section className="home-photos" data-topic="photos" aria-labelledby="home-photos-title">
            <h2 id="home-photos-title" className="home-heading">Photos</h2>
            <div className="home-globe"><Suspense fallback={null}><PhotoGlobe whole /></Suspense></div>
            <ArrowButton to="/photos">Photos</ArrowButton>
          </section>

          <section className="home-music" data-topic="music" aria-labelledby="home-music-title">
            <div className="home-column">
              <h2 id="home-music-title" className="home-heading">Music</h2>
              <div className="home-crate"><Suspense fallback={null}><Crate /></Suspense></div>
            </div>
          </section>
        </div>

        <footer className="home-end" aria-label="Résumé and contact" onFocus={uncover}>
          <h2 className="sr-only">Résumé</h2>
          <Lines title="Experience" lines={roles} />
          <Lines title="Education" lines={education} />
          <Lines title="Honors" lines={honors} />
          <div className="home-end-contact">
              <nav className="home-end-links" aria-label="Contact">
                {footerLinks.map(({ label, href }) => <a key={label} href={href} {...(href.startsWith("mailto:") ? {} : { target: "_blank", rel: "noopener noreferrer" })}>{label}</a>)}
              </nav>
              <details className="home-credits" onToggle={event => { if (event.currentTarget.open) event.currentTarget.lastElementChild?.scrollIntoView({ block: "nearest" }); }}>
                <summary>Globe credits<Plus aria-hidden="true" strokeWidth={1.5} /></summary>
                <p>
                  <a href="https://svs.gsfc.nasa.gov/4439" target="_blank" rel="noopener noreferrer">NASA’s Scientific Visualization Studio</a> and Blue Marble by Reto Stöckli and Robert Simmon, adapted, <a href="https://creativecommons.org/licenses/by-sa/3.0/" target="_blank" rel="noopener noreferrer">CC BY-SA 3.0</a>. City lights by <a href="https://science.nasa.gov/earth/earth-observatory/earth-at-night/maps" target="_blank" rel="noopener noreferrer">NASA Earth Observatory</a>, shown after dark in Seattle.
                </p>
              </details>
          </div>
        </footer>
      </main>
      <SiteHeader open={sidebarOpen} onToggle={toggleSidebar} />
    </div>
  );
}
