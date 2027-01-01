import { Arrows } from "./ArrowButton";
import NewsOutlet from "./NewsOutlet";

export interface ProjectSourceLink {
  label: string;
  href: string;
}

/** Links under a project section, as buttons that match the chat box. Two to a row, and an odd one out takes a row of its own. */
export default function ProjectSourceLinks({ links }: { links: ProjectSourceLink[] }) {
  return (
    <div className="project-links">
      {links.map(({ label, href }) => {
        // "Reuters: the headline" puts the outlet's logo above the headline.
        const [, outlet, headline] = /^(.+?): (.+)$/.exec(label) ?? [];
        return (
          <a key={href} href={href} target="_blank" rel="noopener noreferrer" className="arrow-button project-link">
            <span>{outlet ? <><span className="project-link-outlet"><NewsOutlet name={outlet} /><span className="sr-only">: </span></span>{headline}</> : label}</span>
            <Arrows />
          </a>
        );
      })}
    </div>
  );
}
