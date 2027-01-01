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
import ReadMore from "./ReadMore";
import useFadeIn from "./useFadeIn";
import "../home/home.css";
import "./project.css";

export const slugify = (value: string) => value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

/** The point of each opening picture that stays in view. Most windows show a wide strip of it, so the height matters most. */
const FOCUS: Record<string, string> = {
  "openai-product-testing-and-feedback": "50% 62%",
  "congressional-office-setup-100-day-report": "50% 30%",
  "artificial-intelligence-in-state-government-index": "30% 34%",
  "senior-thesis-local-journalism": "50% 72%",
  "fulbright-focus-group-sponsored-by-openai": "40% 22%",
  "boehringer-cares-foundation-rebrand-strategy-shift": "35% 30%",
};

interface ProjectLayoutProps {
  id: string;
  title: string;
  summary: string;
  /** The picture under the title. */
  image: { src: string; alt: string };
  children: ReactNode;
}

/** Every project page: the AI pane on the left, the story on the right. */
export default function ProjectLayout({ id, title, summary, image, children }: ProjectLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useSidebarState();
  const offset = !useIsMobile() && sidebarOpen;
  const page = useRef<HTMLElement>(null);
  useFadeIn(page);
  const toggleSidebar = () => setSidebarOpen(open => !open);

  return (
    <div className="home project" data-project-id={id}>
      <Sidebar open={sidebarOpen} onToggle={toggleSidebar} onClose={() => setSidebarOpen(false)} showToggle={false} />
      <div className="home-page">
        <div className="home-pane" {...(offset ? { inert: "" } : {})}><div className="home-pane-inner">
          <AskBox about={id} suggestions={projectSets(id)} />
        </div></div>
        <main ref={page} className="project-page">
          <header className="project-opening">
            <h1 className="starts-page">{title}</h1>
            <p className="project-summary">{closeLine(summary)}</p>
            <div className="project-opening-picture"><ProjectPicture {...image} eager focus={FOCUS[id]} /><ReadMore /></div>
          </header>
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

export function ProjectSection({ heading, hideHeading, layout, children }: { heading: string; hideHeading?: boolean; layout?: "post"; children: ReactNode }) {
  const id = slugify(heading);
  return (
    <section id={id} className="project-section" data-layout={layout} aria-labelledby={`${id}-heading`}>
      <h2 id={`${id}-heading`} className={hideHeading ? "sr-only" : undefined}>{heading}</h2>
      {children}
    </section>
  );
}

/** Every picture on a project page fills the column at one shape, unless it says otherwise. */
export function ProjectPicture({ src, alt, natural, eager, focus, credit }: { src: string; alt: string; natural?: boolean; eager?: boolean; focus?: string; credit?: ReactNode }) {
  const [missing, setMissing] = useState(false);
  if (missing) return null;
  return (
    <figure className="project-picture">
      <div className="loading-frame" data-natural={natural || undefined}>
        <img src={sizedPhoto(src, "card")} alt={alt} loading={eager ? "eager" : "lazy"} decoding="async" style={{ objectPosition: focus }} {...(eager ? { fetchpriority: "high" } : {})} onError={event => { if (event.currentTarget.getAttribute("src") !== src) showStoredPhoto(event.currentTarget, src); else if (!eager) setMissing(true); }} />
      </div>
      {credit && <figcaption>{credit}</figcaption>}
    </figure>
  );
}

export function ProjectStats({ stats }: { stats: { value: string; label: string }[] }) {
  return (
    <dl className="project-stats" data-count={stats.length}>
      {stats.map(({ value, label }) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
    </dl>
  );
}
