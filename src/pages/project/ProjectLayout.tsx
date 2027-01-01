import { type CSSProperties, type ReactNode, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import AskBox from "@/components/AskBox";
import Sidebar from "@/components/Sidebar";
import SiteHeader from "@/components/SiteHeader";
import { useIsMobile } from "@/hooks/use-mobile";
import { closeLine } from "@/lib/closeLine";
import { useRouteNavigation } from "@/lib/routeNavigation";
import { useSidebarState } from "@/lib/siteChrome";
import { projectSets } from "@/lib/suggestions";
import NextProject from "./NextProject";
import { OpeningPicture, openingTitle, useOpening } from "./ProjectOpening";
import ReadMore from "./ReadMore";
import useFadeIn from "./useFadeIn";
import "../home/home.css";
import "./project.css";

export const slugify = (value: string) => value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

/** Arriving in place, the title is already showing, and would blink if the page began any other way. */
const AT_START = { style: { "--opened": 0 } as CSSProperties, "data-at-start": "" };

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
  const restoring = useRouteNavigation()?.restoring;
  const [inPlace] = useState(() => state?.inPlace === true && !restoring);
  useOpening(root, inPlace);
  useFadeIn(page);
  const toggleSidebar = () => setSidebarOpen(open => !open);

  return (
    <div ref={root} className="home project" data-project-id={id} {...(inPlace ? AT_START : {})}>
      <Sidebar open={sidebarOpen} onToggle={toggleSidebar} onClose={() => setSidebarOpen(false)} showToggle={false} />
      <div className="home-page">
        <div className="home-pane" {...(offset ? { inert: "" } : {})}><div className="home-pane-inner">
          <AskBox about={id} suggestions={projectSets(id)} />
        </div></div>
        <main ref={page} className="project-page">
          <header className="project-opening">
            <h1>{openingTitle(id)}</h1>
            <div className="project-opening-picture"><OpeningPicture id={id} {...image} arrives={inPlace ? "already" : "first"} /><ReadMore /></div>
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

export function ProjectSection({ heading, hideHeading, layout, children }: { heading: string; hideHeading?: boolean; layout?: "post"; children: ReactNode }) {
  const id = slugify(heading);
  return (
    <section id={id} className="project-section" data-layout={layout} aria-labelledby={`${id}-heading`}>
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
