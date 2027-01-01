import { useEffect, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import { Arrows } from "@/components/ArrowButton";
import PlayMark from "@/components/PlayMark";
import ProjectSourceLinks from "@/components/ProjectSourceLinks";
import { useTheme } from "@/components/ThemeProvider";
import { closeLine } from "@/lib/closeLine";
import { projectItems, type ProjectMedia } from "@/lib/siteContent";
import NotFound from "./NotFound";
import { ProjectPicture } from "./project/ProjectPicture";
import ProjectLayout, { ProjectSection, ProjectStats, ProjectText } from "./project/ProjectLayout";

/** A post from X, as tall as X says it is, so it never scrolls inside its frame. X hears nothing from a visitor until they ask for the post, so until then it is only its name and a link.
 * Without scrolling="no", some browsers leave a white strip for a scroll bar. */
function Post({ href, title, theme }: { href: string; title: string; theme: string }) {
  const frame = useRef<HTMLIFrameElement>(null);
  // It keeps the look it loaded with, because changing it would load the whole post again.
  const [look] = useState(theme);
  const [height, setHeight] = useState<number>();
  const [asked, setAsked] = useState(false);
  useEffect(() => {
    const heard = (event: MessageEvent) => {
      if (event.source !== frame.current?.contentWindow || event.origin !== "https://platform.twitter.com") return;
      const tall = Number(event.data?.["twttr.embed"]?.params?.[0]?.height);
      if (tall > 100 && tall < 2000) setHeight(tall);
    };
    window.addEventListener("message", heard);
    return () => window.removeEventListener("message", heard);
  }, []);
  if (!asked) return (
    <div className="project-post-card">
      <button type="button" className="arrow-button project-link" onClick={() => setAsked(true)}><span><span className="project-link-outlet">Load the post from X<span className="sr-only">: </span></span>{title}</span></button>
      <a href={href} target="_blank" rel="noopener noreferrer" className="arrow-button project-link"><span>See it on X</span><Arrows /></a>
    </div>
  );
  return (
    <div className="project-post" style={{ height }}>
      {!height && <a href={href} target="_blank" rel="noopener noreferrer">See it on X</a>}
      <iframe ref={frame} src={`https://platform.twitter.com/embed/Tweet.html?dnt=true&theme=${look}&id=${href.split("/").pop()}`} title={title} scrolling="no" allowFullScreen />
    </div>
  );
}

function Media({ media }: { media: ProjectMedia }) {
  const { resolvedTheme } = useTheme();
  if (media.type === "x-post" && media.href) return <Post href={media.href} title={media.title ?? "Post on X"} theme={resolvedTheme} />;
  if (media.type === "video" && media.href) return (
    <figure className="project-picture">
      <a className="project-video loading-frame" href={media.href} target="_blank" rel="noopener noreferrer" aria-label={`Watch ${media.title}`}>
        {media.poster && <img src={media.poster} alt="" loading="lazy" decoding="async" />}
        <span><PlayMark /></span>
      </a>
      <figcaption>{media.title}</figcaption>
    </figure>
  );
  if (media.images?.length) return <div className="project-pair" data-shape={media.layout}>{media.images.map(({ src, alt }) => <ProjectPicture key={src} src={src} alt={alt} />)}</div>;
  if (media.src) return <ProjectPicture src={media.src} alt={media.alt ?? ""} natural={media.natural} width={media.width} height={media.height} credit={media.caption} />;
  return null;
}

export default function ProjectDetailPage() {
  const { id } = useParams<{ id: string }>();
  const project = projectItems.find(item => item.id === id);
  if (!project) return <NotFound />;

  return (
    <ProjectLayout key={project.id} id={project.id} summary={project.summary} image={{ src: project.image, alt: project.imageAlt ?? project.title }}>
      {project.lead && <ProjectText paragraphs={[project.lead]} />}
      {project.sections.map(section => {
        const media = (top: boolean) => section.media?.filter(item => (item.placement === "top") === top).map((item, index) => <Media key={index} media={item} />);
        return (
          <ProjectSection key={section.heading} heading={section.heading} hideHeading={section.hideHeading} layout={section.layout}>
            {media(true)}
            {section.pullQuote && <blockquote><p>{closeLine(`“${section.pullQuote}”`)}</p>{section.quoteBy && <footer>{section.quoteBy}</footer>}</blockquote>}
            {section.paragraphs && <ProjectText paragraphs={section.paragraphs} questions={section.questions} />}
            {section.bullets && <ul>{section.bullets.map(text => <li key={text}>{closeLine(text)}</li>)}</ul>}
            {section.stats && <ProjectStats stats={section.stats} />}
            {media(false)}
            {section.links && <ProjectSourceLinks links={section.links} />}
          </ProjectSection>
        );
      })}
    </ProjectLayout>
  );
}
