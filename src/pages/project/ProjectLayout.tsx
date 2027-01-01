import { type ReactNode, useRef, useState } from "react";
import { ChevronRight } from "lucide-react";
import { Link } from "react-router-dom";
import { showStoredPhoto, sizedPhoto } from "@/lib/photoSize";
import AskBox from "@/components/AskBox";
import Sidebar from "@/components/Sidebar";
import SiteHeader from "@/components/SiteHeader";
import { useIsMobile } from "@/hooks/use-mobile";
import { closeLine } from "@/lib/closeLine";
import { useSidebarState } from "@/lib/siteChrome";
import { projectSets } from "@/lib/suggestions";
import { nextProject } from "@/lib/siteContent";
import { OpeningPicture, openingTitle, useOpening } from "./ProjectOpening";
import ReadMore from "./ReadMore";
import useFadeIn from "./useFadeIn";
import "../home/home.css";
import "./project.css";

export const slugify = (value: string) => value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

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
  useOpening(root);
  useFadeIn(page);
  const toggleSidebar = () => setSidebarOpen(open => !open);

  return (
    <div ref={root} className="home project" data-project-id={id}>
      <Sidebar open={sidebarOpen} onToggle={toggleSidebar} onClose={() => setSidebarOpen(false)} showToggle={false} />
      <div className="home-page">
        <div className="home-pane" {...(offset ? { inert: "" } : {})}><div className="home-pane-inner">
          <AskBox about={id} suggestions={projectSets(id)} />
        </div></div>
        <main ref={page} className="project-page">
          <div className="project-title"><h1>{openingTitle(id)}</h1></div>
          <header className="project-opening">
            <div className="project-title-room" aria-hidden="true">{openingTitle(id)}</div>
            <div className="project-opening-picture"><OpeningPicture id={id} {...image} /><ReadMore /></div>
          </header>
          <div className="project-text"><p>{closeLine(summary)}</p></div>
          {children}
          <NextProject after={id} />
        </main>
      </div>
      <SiteHeader open={sidebarOpen} onToggle={toggleSidebar} />
    </div>
  );
}

/** The way on, with a picture of the next page. */
function NextProject({ after }: { after: string }) {
  const next = nextProject(after);
  return (
    <Link className="project-next" to={`/projects/${next.id}`}>
      <span className="project-next-words">
        <span>Next project</span>
        <span>{next.title}<ChevronRight aria-hidden="true" strokeWidth={2.1} /></span>
      </span>
      <span className="project-next-picture loading-frame"><img src={sizedPhoto(next.image, "card")} alt="" loading="lazy" decoding="async" onError={event => showStoredPhoto(event.currentTarget, next.image)} /></span>
    </Link>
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
