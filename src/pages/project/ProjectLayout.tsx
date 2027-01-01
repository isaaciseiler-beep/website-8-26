import { type ReactNode, useEffect, useRef, useState } from "react";
import { ChevronRight, ChevronDown } from "lucide-react";
import { Link } from "react-router-dom";
import { showStoredPhoto, sizedPhoto } from "@/lib/photoSize";
import AskBox from "@/components/AskBox";
import BackArrow from "@/components/BackArrow";
import Sidebar from "@/components/Sidebar";
import SiteHeader from "@/components/SiteHeader";
import { useIsMobile } from "@/hooks/use-mobile";
import { closeLine } from "@/lib/closeLine";
import { motionReduced } from "@/hooks/useMotionPreference";
import useProjectReturn from "@/hooks/useProjectReturn";
import { useSidebarState } from "@/lib/siteChrome";
import { projectSets } from "@/lib/suggestions";
import { nextProject } from "@/lib/siteContent";
import "../home/home.css";
import "./project.css";

export const slugify = (value: string) => value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

/** Follows the section crossing the upper part of the window, and fills the line beside the list to match. */
function useReading(headings: string[]) {
  const line = useRef<HTMLSpanElement>(null);
  const [current, setCurrent] = useState(0);
  const key = headings.join("|");
  useEffect(() => {
    const sections = key.split("|").map(heading => document.getElementById(slugify(heading)));
    let frame = 0;
    const read = () => {
      frame = 0;
      const mark = innerHeight * 0.4;
      const tops = sections.map(section => section?.getBoundingClientRect().top ?? Infinity);
      const page = document.documentElement;
      const left = page.scrollHeight - innerHeight - scrollY;
      const last = sections.length - 1;
      // The last sections can be too short to reach the mark, so the foot of the page counts as the end.
      const now = left < 4 ? last : Math.max(0, tops.reduce((found, top, index) => top <= mark ? index : found, 0));
      const start = now === 0 ? tops[0] + scrollY - mark : 0;
      const end = now < last ? tops[now + 1] : tops[now] + left + mark;
      const within = now === 0 ? scrollY / Math.max(1, tops[1] + scrollY - mark - Math.min(0, start)) : (mark - tops[now]) / Math.max(1, end - tops[now]);
      const progress = left < 4 ? 1 : (now + Math.max(0, Math.min(1, within))) / sections.length;
      if (line.current) line.current.style.transform = `scaleY(${progress})`;
      setCurrent(now);
    };
    const schedule = () => { frame ||= requestAnimationFrame(read); };
    const observer = new ResizeObserver(schedule);
    observer.observe(document.documentElement);
    window.addEventListener("scroll", schedule, { passive: true });
    schedule();
    return () => { cancelAnimationFrame(frame); observer.disconnect(); window.removeEventListener("scroll", schedule); };
  }, [key]);
  return { line, current };
}

function Contents({ headings, current, onChoose }: { headings: string[]; current: number; onChoose?: () => void }) {
  return (
    <ol>
      {headings.map((heading, index) => (
        <li key={heading}>
          <a href={`#${slugify(heading)}`} aria-current={index === current ? "location" : undefined} onClick={event => {
            event.preventDefault();
            onChoose?.();
            const section = document.getElementById(slugify(heading));
            // An introduction shows no heading, and is the top of the page to a reader.
            (section?.querySelector("h2.sr-only") ? document.documentElement : section)?.scrollIntoView({ behavior: motionReduced() ? "instant" : "smooth", block: "start" });
            section?.focus({ preventScroll: true });
          }}>{heading}</a>
        </li>
      ))}
    </ol>
  );
}

interface ProjectLayoutProps {
  id: string;
  title: string;
  summary: string;
  /** The picture the page opens with. */
  image: { src: string; alt: string };
  /** The page's sections, in order. */
  headings: string[];
  children: ReactNode;
}

/** Every project page: where you are and the AI pane on the left, the story on the right. */
export default function ProjectLayout({ id, title, summary, image, headings, children }: ProjectLayoutProps) {
  const { back, label } = useProjectReturn();
  const [sidebarOpen, setSidebarOpen] = useSidebarState();
  const offset = !useIsMobile() && sidebarOpen;
  const { line, current } = useReading(headings);
  const [listOpen, setListOpen] = useState(false);
  const toggleSidebar = () => setSidebarOpen(open => !open);

  return (
    <div className="home project" data-project-id={id}>
      <Sidebar open={sidebarOpen} onToggle={toggleSidebar} onClose={() => setSidebarOpen(false)} showToggle={false} />
      <div className="home-page">
        <div className="project-bar" onKeyDown={event => { if (event.key === "Escape") setListOpen(false); }}>
          <button type="button" aria-expanded={listOpen} aria-controls="project-bar-list" onClick={() => setListOpen(open => !open)}>
            <span>{headings[current]}</span><ChevronDown aria-hidden="true" strokeWidth={1.5} />
          </button>
          <nav id="project-bar-list" aria-label="On this page" hidden={!listOpen}>
            <button type="button" className="project-bar-back" onClick={back}>{label}</button>
            <Contents headings={headings} current={current} onChoose={() => setListOpen(false)} />
          </nav>
        </div>
        <div className="home-pane" {...(offset ? { inert: "" } : {})}><div className="home-pane-inner">
          <div className="project-side">
          <BackArrow onClick={back} label={label} className="project-back" />
          <nav className="project-contents" aria-label="On this page">
            <span className="project-line" aria-hidden="true"><span ref={line} /></span>
            <Contents headings={headings} current={current} />
          </nav>
          </div>
          <AskBox about={id} suggestions={projectSets(id)} />
        </div></div>
        <main className="project-page">
          <header className="project-opening">
            <ProjectPicture {...image} eager />
            <h1>{title}</h1>
            <p className="project-summary">{closeLine(summary)}</p>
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

export function ProjectSection({ heading, hideHeading, layout, children }: { heading: string; hideHeading?: boolean; layout?: "pair" | "post"; children: ReactNode }) {
  const id = slugify(heading);
  return (
    <section id={id} className="project-section" data-layout={layout} aria-labelledby={`${id}-heading`} tabIndex={-1}>
      <h2 id={`${id}-heading`} className={hideHeading ? "sr-only" : undefined}>{heading}</h2>
      {children}
    </section>
  );
}

/** Every picture on a project page fills the column at one shape, unless it says otherwise. */
export function ProjectPicture({ src, alt, natural, eager, credit }: { src: string; alt: string; natural?: boolean; eager?: boolean; credit?: ReactNode }) {
  const [missing, setMissing] = useState(false);
  if (missing) return null;
  return (
    <figure className="project-picture">
      <div className="loading-frame" data-natural={natural || undefined}>
        <img src={sizedPhoto(src, "card")} alt={alt} loading={eager ? "eager" : "lazy"} decoding="async" {...(eager ? { fetchpriority: "high" } : {})} onError={event => { if (event.currentTarget.getAttribute("src") !== src) showStoredPhoto(event.currentTarget, src); else if (!eager) setMissing(true); }} />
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
