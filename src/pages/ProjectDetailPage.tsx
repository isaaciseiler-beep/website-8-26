import { Play } from "lucide-react";
import { Navigate, useParams } from "react-router-dom";
import ProjectSourceLinks from "@/components/ProjectSourceLinks";
import { useTheme } from "@/components/ThemeProvider";
import { projectItems, type ProjectMedia } from "@/lib/siteContent";
import ProjectLayout, { ProjectPicture, ProjectSection, ProjectStats } from "./project/ProjectLayout";

function Media({ media }: { media: ProjectMedia }) {
  const { resolvedTheme } = useTheme();
  if (media.type === "x-post" && media.href) return (
    <iframe className="project-post" src={`https://platform.twitter.com/embed/Tweet.html?dnt=true&theme=${resolvedTheme}&id=${media.href.split("/").pop()}`} title={media.title ?? "Post on X"} loading="lazy" allowFullScreen />
  );
  if (media.type === "video" && media.href) return (
    <a className="project-video" href={media.href} target="_blank" rel="noopener noreferrer">
      {media.poster && <img src={media.poster} alt="" loading="lazy" decoding="async" />}
      <span>{media.title}<Play aria-hidden="true" fill="currentColor" strokeWidth={0} /></span>
    </a>
  );
  if (media.images?.length) return <div className="project-pair">{media.images.map(({ src, alt }) => <ProjectPicture key={src} src={src} alt={alt} />)}</div>;
  if (media.src) return <ProjectPicture src={media.src} alt={media.alt ?? ""} natural={media.natural} credit={media.caption} />;
  return null;
}

export default function ProjectDetailPage() {
  const { id } = useParams<{ id: string }>();
  const project = projectItems.find(item => item.id === id);
  if (!project) return <Navigate to="/work" replace />;

  return (
    <ProjectLayout id={project.id} title={project.title} ask={project.ask} question={project.question} headings={project.sections.map(section => section.heading)}>
      <p className="project-summary">{project.summary}</p>
      <div className="project-hero"><ProjectPicture src={project.image} alt={project.imageAlt ?? project.title} picture={project.id} eager /></div>
      {project.lead && <p className="project-lead">{project.lead}</p>}
      {project.sections.map(section => {
        const media = (top: boolean) => section.media?.filter(item => (item.placement === "top") === top).map((item, index) => <Media key={index} media={item} />);
        return (
          <ProjectSection key={section.heading} heading={section.heading} hideHeading={section.hideHeading}>
            {media(true)}
            {section.pullQuote && <blockquote><p>“{section.pullQuote}”</p>{section.quoteBy && <footer>{section.quoteBy}</footer>}</blockquote>}
            {section.paragraphs?.map(text => <p key={text}>{text}</p>)}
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
