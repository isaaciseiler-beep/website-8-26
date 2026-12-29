import { type FocusEvent, lazy, Suspense } from "react";
import { motion } from "framer-motion";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { Link, Navigate, useLocation, useSearchParams } from "react-router-dom";
import AskBox from "@/components/AskBox";
import PhotoStrip from "@/components/PhotoStrip";
import Sidebar from "@/components/Sidebar";
import SiteHeader from "@/components/SiteHeader";
import { useIsMobile } from "@/hooks/use-mobile";
import { useMotionPreference, useNavigationMotion } from "@/hooks/useMotionPreference";
import { MOTION_DURATION, MOTION_EASE } from "@/lib/motion";
import { useSidebarState } from "@/lib/siteChrome";
import { footerLinks, photoRows, projectRows, resume, type HomeCard } from "./home/homeContent";
import "./home/home.css";

const Radio = lazy(() => import("@/components/Radio"));
const PhotoGlobe = lazy(() => import("@/components/PhotoGlobeFooter"));

function Card({ card, eager, state }: { card: HomeCard; eager?: boolean; state?: object }) {
  const reduced = useMotionPreference();
  return (
    <motion.article className="home-card" initial={reduced || eager ? false : { opacity: 0 }} whileInView={{ opacity: 1 }}
      viewport={{ once: true, margin: "0px 0px -8% 0px" }} transition={{ duration: reduced ? 0 : MOTION_DURATION.reveal * 1.6, ease: MOTION_EASE }}>
      <Link to={card.href} state={state} aria-label={card.detail ? `${card.title}, ${card.detail}` : `Open ${card.title} album`}>
        <img src={card.image} alt="" loading={eager ? "eager" : "lazy"} decoding="async" draggable={false} style={{ objectPosition: card.focus }} />
        <span className="home-card-caption" aria-hidden="true"><span>{card.title}</span>{card.detail && <span>{card.detail}</span>}</span>
      </Link>
    </motion.article>
  );
}

function Rows({ rows, eager = false, state }: { rows: HomeCard[][]; eager?: boolean; state?: object }) {
  return <>{rows.map((row, index) => <div key={row[0]?.key ?? index} className={`home-row${row.length > 1 ? " home-row--pair" : ""}`}>
    {row.map(card => <Card key={card.key} card={card} eager={eager && index === 0} state={state} />)}
  </div>)}</>;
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
  const toggleSidebar = () => setSidebarOpen(open => !open);

  // Album links used to live on the homepage.
  if (params.has("album")) return <Navigate to={{ pathname: "/photos", search: location.search }} replace />;

  return (
    <div className="home">
      <Sidebar open={sidebarOpen} onToggle={toggleSidebar} onClose={() => setSidebarOpen(false)} showToggle={false} />
      <motion.main className="home-page" initial={false} animate={{ marginLeft: offset ? 200 : 0 }} transition={navigationMotion}>
        <section className="home-sheet home-work" aria-label="Work">
          <div className="home-split">
            <div className="home-rail">
              <h1 className="sr-only">Isaac Seiler</h1>
              <AskBox />
            </div>
            <div className="home-stack">
              <Rows rows={projectRows} eager state={{ fromExplore: true }} />
              <Link className="home-rail-note home-more" to="/work">All projects<ArrowRight aria-hidden="true" strokeWidth={1.5} /></Link>
            </div>
          </div>
        </section>

        <section className="home-sheet home-photos dark" aria-labelledby="home-photos-title">
          <div className="home-split">
            <div className="home-rail">
              <h2 id="home-photos-title">Photos</h2>
              <Link className="home-rail-note" to="/photos">All albums</Link>
            </div>
            <div className="home-stack"><PhotoStrip /><Rows rows={photoRows} /></div>
          </div>
          <div className="home-globe"><Suspense fallback={null}><PhotoGlobe /></Suspense></div>
        </section>

        <section className="home-sheet home-music" aria-labelledby="home-music-title">
          <div className="home-split">
            <div className="home-rail">
              <h2 id="home-music-title">Music</h2>
              <p className="home-rail-note">Turn the dial.</p>
            </div>
            <div className="home-radio"><Suspense fallback={null}><Radio inline /></Suspense></div>
          </div>
        </section>

        <footer className="home-end dark" aria-label="Résumé and contact" onFocus={uncover}>
          <div className="home-split">
            <nav className="home-end-links" aria-label="Contact">
              {footerLinks.map(({ label, href }) => <a key={label} href={href} {...(href.startsWith("mailto:") ? {} : { target: "_blank", rel: "noopener noreferrer" })}>
                {label}<ArrowUpRight aria-hidden="true" strokeWidth={1.5} />
              </a>)}
            </nav>
            <section aria-labelledby="home-resume-title">
              <h2 id="home-resume-title">Experience</h2>
              <ul className="home-resume">
                {resume.map(({ id, organization, role, years, href }) => {
                  const row = <><span className="home-resume-place">{organization}</span><span className="home-resume-role">{role}</span><span className="home-resume-years">{years}</span></>;
                  return <li key={id}>{href ? <Link to={href} state={{ fromExplore: true }}>{row}</Link> : <div>{row}</div>}</li>;
                })}
              </ul>
            </section>
          </div>
        </footer>
      </motion.main>
      <SiteHeader open={sidebarOpen} onToggle={toggleSidebar} />
    </div>
  );
}
