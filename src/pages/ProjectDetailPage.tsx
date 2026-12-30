import { useEffect, useRef, useState } from "react";
import { Play } from "lucide-react";
import { Navigate, useParams } from "react-router-dom";
import ProjectSourceLinks from "@/components/ProjectSourceLinks";
import { useTheme } from "@/components/ThemeProvider";
import { projectItems, type ProjectMedia } from "@/lib/siteContent";
import ProjectLayout, { ProjectPicture, ProjectSection, ProjectStats, ProjectText } from "./project/ProjectLayout";

/** A post from X, as tall as X says it is. A plain link waits behind it, for when X is blocked. */
function Post({ href, title, theme }: { href: string; title: string; theme: string }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [height, setHeight] = useState<number>();
  useEffect(() => {
    const heard = (event: MessageEvent) => {
      if (event.source !== frame.current?.contentWindow || event.origin !== "https://platform.twitter.com") return;
      const tall = Number(event.data?.["twttr.embed"]?.params?.[0]?.height);
      if (tall > 100 && tall < 2000) setHeight(tall);
    };
    window.addEventListener("message", heard);
    return () => window.removeEventListener("message", heard);
  }, []);
  return (
    <div className="project-post" style={{ height }}>
      {!height && <a href={href} target="_blank" rel="noopener noreferrer">See it on X</a>}
      <iframe ref={frame} src={`https://platform.twitter.com/embed/Tweet.html?dnt=true&theme=${theme}&id=${href.split("/").pop()}`} title={title} loading="lazy" allowFullScreen />
    </div>
  );
}

function Media({ media }: { media: ProjectMedia }) {
  const { resolvedTheme } = useTheme();
  if (media.type === "x-post" && media.href) return <Post href={media.href} title={media.title ?? "Post on X"} theme={resolvedTheme} />;
  if (media.type === "video" && media.href) return (
    <a className="project-video" href={media.href} target="_blank" rel="noopener noreferrer">
      {media.poster && <img src={media.poster} alt="" loading="lazy" decoding="async" />}
      <span>{media.title}<Play aria-hidden="true" fill="currentColor" strokeWidth={0} /></span>
    </a>
  );
  if (media.images?.length) return <div className="project-pair" data-shape={media.layout}>{media.images.map(({ src, alt }) => <ProjectPicture key={src} src={src} alt={alt} />)}</div>;
  if (media.src) return <ProjectPicture src={media.src} alt={media.alt ?? ""} natural={media.natural} credit={media.caption} />;
  return null;
}

export default function ProjectDetailPage() {
  const { id } = useParams<{ id: string }>();
  const project = projectItems.find(item => item.id === id);
  if (!project) return <Navigate to="/work" replace />;

  return (
    <ProjectLayout key={project.id} id={project.id} title={project.title} ask={project.ask} question={project.question} headings={project.sections.map(section => section.heading)}>
      <p className="project-summary">{project.summary}</p>
      <div className="project-hero"><ProjectPicture src={project.image} alt={project.imageAlt ?? project.title} picture={project.id} eager /></div>
      {project.lead && <p className="project-lead">{project.lead}</p>}
      {project.sections.map(section => {
        const media = (top: boolean) => section.media?.filter(item => (item.placement === "top") === top).map((item, index) => <Media key={index} media={item} />);
        // One paragraph alone sits beside its heading.
        const layout = section.layout ?? (section.paragraphs?.length === 1 && !section.media && !section.pullQuote ? "aside" : undefined);
        return (
          <ProjectSection key={section.heading} heading={section.heading} hideHeading={section.hideHeading} layout={layout}>
            {media(true)}
            {section.pullQuote && <blockquote><p>“{section.pullQuote}”</p>{section.quoteBy && <footer>{section.quoteBy}</footer>}</blockquote>}
            {section.paragraphs && <ProjectText paragraphs={section.paragraphs} open={section.open} questions={section.questions} />}
            {section.bullets && <ul>{section.bullets.map(text => <li key={text}>{text}</li>)}</ul>}
            {section.stats && <ProjectStats stats={section.stats} />}
            {media(false)}
            {section.links && <ProjectSourceLinks links={section.links} />}
          </ProjectSection>
        );
      })}
    </ProjectLayout>
  );
}
