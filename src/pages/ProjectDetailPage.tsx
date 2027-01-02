import { useParams } from "react-router-dom";
import PlayMark from "@/components/PlayMark";
import ProjectSourceLinks from "@/components/ProjectSourceLinks";
import { closeLine } from "@/lib/closeLine";
import { projectItems, type ProjectMedia } from "@/lib/siteContent";
import NotFound from "./NotFound";
import { ProjectPicture } from "./project/ProjectPicture";
import ProjectRows from "./project/ProjectRows";
import ProjectLayout, { ProjectSection, ProjectStats, ProjectText } from "./project/ProjectLayout";

function Media({ media }: { media: ProjectMedia }) {
  if (media.type === "video" && media.href) return (
    <figure className="project-picture">
      <a className="project-video loading-frame" href={media.href} target="_blank" rel="noopener noreferrer" aria-label={`Watch ${media.title}`}>
        {media.poster && <img src={media.poster} alt="" loading="lazy" decoding="async" />}
        <span><PlayMark /></span>
      </a>
      <figcaption>{media.title}</figcaption>
    </figure>
  );
  if (media.images?.length) return <div className="project-pair">{media.images.map(({ src, alt, focus }) => <ProjectPicture key={src} src={src} alt={alt} focus={focus} />)}</div>;
  if (media.src) return <ProjectPicture src={media.src} alt={media.alt ?? ""} natural={media.natural} width={media.width} height={media.height} focus={media.focus} credit={media.caption} />;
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
          <ProjectSection key={section.heading} heading={section.heading} hideHeading={section.hideHeading}>
            {media(true)}
            {section.pullQuote && <blockquote><p>{closeLine(`“${section.pullQuote}”`)}</p>{section.quoteBy && <footer>{section.quoteBy}</footer>}</blockquote>}
            {section.paragraphs && <ProjectText paragraphs={section.paragraphs} questions={section.questions} />}
            {section.bullets && <ul>{section.bullets.map(text => <li key={text}>{closeLine(text)}</li>)}</ul>}
            {section.stats && <ProjectStats stats={section.stats} />}
            {section.rows && <ProjectRows items={section.rows.items} />}
            {media(false)}
            {section.links && <ProjectSourceLinks links={section.links} />}
          </ProjectSection>
        );
      })}
    </ProjectLayout>
  );
}
