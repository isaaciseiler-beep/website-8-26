import { type ReactNode, useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import AskBox from "@/components/AskBox";
import Sidebar from "@/components/Sidebar";
import SiteHeader from "@/components/SiteHeader";
import { useIsMobile } from "@/hooks/use-mobile";
import { closeLine } from "@/lib/closeLine";
import { useSidebarState } from "@/lib/siteChrome";
import { nextProject } from "@/lib/siteContent";
import { projectSets } from "@/lib/suggestions";
import NextProject from "./NextProject";
import { OpeningPicture, openingTitle, useOpening } from "./ProjectOpening";
import ReadMore from "./ReadMore";
import useFadeIn from "./useFadeIn";
import "../home/home.css";
import "./project.css";

export const slugify = (value: string) => value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

/** Arriving in place, the title is already showing, and would blink if the page began any other way. */
const AT_START = { "data-at-start": "" };

interface ProjectLayoutProps {
  id: string;
  summary: string;
  /** The opening picture. */
  image: { src: string; alt: string };
  children: ReactNode;
}

/** Every project page: an opening screen with the title and picture, then the AI pane on the left and the story on the right. */
export default function ProjectLayout({ id, summary, image, children }: ProjectLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useSidebarState();
  const offset = !useIsMobile() && sidebarOpen;
  const root = useRef<HTMLDivElement>(null);
  const page = useRef<HTMLElement>(null);
  // The page before has already glided this one's picture into place (NextProject.tsx), so it has to be there at once.
  const { state } = useLocation();
  const [inPlace] = useState(() => state?.inPlace === true);
  // That is only true this once, not when someone comes back to it.
  useEffect(() => { if (inPlace) window.history.replaceState({ ...window.history.state, usr: null }, ""); }, [inPlace]);
  const next = nextProject(id);
  const [leaving, setLeaving] = useState(false);
  useOpening(root, inPlace);
  useFadeIn(page);
  const title = openingTitle(leaving ? next.id : id);
  const toggleSidebar = () => setSidebarOpen(open => !open);

  return (
    <div ref={root} className="home project" data-project-id={id} {...(inPlace ? AT_START : {})}>
      <Sidebar open={sidebarOpen} onToggle={toggleSidebar} onClose={() => setSidebarOpen(false)} showToggle={false} />
      <div className="home-page">
        <div className="home-pane" {...(offset ? { inert: "" } : {})}><div className="home-pane-inner">
          {/* The title again, for when an open chat has its place. */}
          <div className="project-title-above" aria-hidden="true"><span>{title}</span></div>
          <AskBox about={id} suggestions={projectSets(id)} />
        </div></div>
        <main ref={page} className="project-page">
          <div className="project-title"><h1 data-hangs={/[gjpqy]\S*$/.test(title) || undefined}>{title}</h1></div>
          <header className="project-opening">
            <div className="project-title-room" aria-hidden="true">{openingTitle(id)}</div>
            <div className="project-opening-picture"><OpeningPicture id={id} {...image} arrives={inPlace ? "already" : "first"} /><ReadMore /></div>
          </header>
          <div className="project-text"><p>{closeLine(summary)}</p></div>
          {children}
          <NextProject id={next.id} image={next.image} onLeave={() => setLeaving(true)} />
        </main>
      </div>
      <SiteHeader open={sidebarOpen} onToggle={toggleSidebar} />
    </div>
  );
}

/** A section's text, in one column as wide as the pictures. */
export function ProjectText({ paragraphs, questions }: { paragraphs: string[]; questions?: boolean }) {
  const [asked, ...lines] = questions ? paragraphs.at(-1)!.split(/(?<=[.?]) /) : [];
  const running = asked ? [...paragraphs.slice(0, -1), asked] : paragraphs;
  return (
    <>
      <div className="project-text">{running.map(text => <p key={text}>{closeLine(text)}</p>)}</div>
      {lines.length > 0 && <ul>{lines.map(line => <li key={line}>{closeLine(line)}</li>)}</ul>}
    </>
  );
}

export function ProjectSection({ heading, hideHeading, children }: { heading: string; hideHeading?: boolean; children: ReactNode }) {
  const id = slugify(heading);
  return (
    <section id={id} className="project-section" aria-labelledby={`${id}-heading`}>
      <h2 id={`${id}-heading`} className={hideHeading ? "sr-only" : undefined}>{heading}</h2>
      {children}
    </section>
  );
}


export function ProjectStats({ stats }: { stats: { value: string; label: string }[] }) {
  return (
    <dl className="project-stats" data-count={stats.length}>
      {stats.map(({ value, label }) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
    </dl>
  );
}
