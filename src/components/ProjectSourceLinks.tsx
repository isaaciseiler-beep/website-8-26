import ChevronRight from "lucide-react/dist/esm/icons/chevron-right.js";

export interface ProjectSourceLink {
  label: string;
  href: string;
}

interface ProjectSourceLinksProps {
  links: ProjectSourceLink[];
}

const ProjectSourceLinks = ({ links }: ProjectSourceLinksProps) => (
  <div className="project-source-links">
    <div className="project-source-links-grid">
      {links.map((link) => {
        // "Reuters: the headline" puts the outlet in its own column.
        const [, outlet, headline] = /^(.+?): (.+)$/.exec(link.label) ?? [];
        return <a
          key={link.href}
          href={link.href}
          target="_blank"
          rel="noopener noreferrer"
          className="project-source-link"
        >
          {outlet ? <span className="project-source-link-label project-source-link-press"><span>{outlet}<span className="sr-only">: </span></span><span>{headline}</span></span>
            : <span className="project-source-link-label">{link.label}</span>}
          <span className="project-source-link-action" aria-hidden="true">
            <ChevronRight className="h-[18px] w-[18px]" strokeWidth={1.65} />
          </span>
        </a>;
      })}
    </div>
  </div>
);

export default ProjectSourceLinks;
