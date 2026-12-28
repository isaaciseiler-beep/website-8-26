import { Link } from 'react-router-dom';
import useActiveProject from './useActiveProject';
import { workYears, type WorkProject } from './workProjects';

const photo = (project: WorkProject) => ({ backgroundImage: `url("${project.large}")`, backgroundPosition: `${project.focus[0]}% ${project.focus[1]}%`, ...(project.pale && { backgroundColor: '#cfcfcf', backgroundBlendMode: 'multiply' }) });

function Year({ year, projects }: { year: number; projects: WorkProject[] }) {
  const { active, last, bind } = useActiveProject();
  const digits = String(year).split('');
  // At rest the digits are shared out among the year's projects.
  const owner = (index: number) => projects[Math.min(projects.length - 1, Math.floor(index * projects.length / digits.length))];
  const shared = projects.length > 1;
  return (
    <section className="year" aria-labelledby={`year-${year}`}>
      <h2 id={`year-${year}`} className="sr-only">{year}</h2>
      <div className="year-digits" data-active={active && shared ? '' : undefined} aria-hidden="true">
        {shared && (
          <div className="year-rest">
            {digits.map((digit, index) => <span key={index} className="year-ink" style={{ ...photo(owner(index)), ...(owner(index).pale && { backgroundSize: 'auto 175%' }) }}>{digit}</span>)}
          </div>
        )}
        <div className="year-full">
          {projects.map(project => (
            <span key={project.id} className="year-ink" style={photo(project)}
              data-shown={(last ?? projects[0].id) === project.id ? '' : undefined} >{digits.map((digit, index) => <b key={index}>{digit}</b>)}</span>
          ))}
        </div>
        <div className="year-hits">
          {digits.map((digit, index) => {
            const project = owner(index);
            const { onPointerEnter, onPointerLeave } = bind(project.id);
            return <Link key={index} tabIndex={-1} to={project.href} state={{ fromWork: true }} onPointerEnter={onPointerEnter} onPointerLeave={onPointerLeave}>{digit}</Link>;
          })}
        </div>
      </div>
      <ul className="year-list">
        {projects.map(project => (
          <li key={project.id}>
            <Link to={project.href} state={{ fromWork: true }} data-dim={active && active !== project.id ? '' : undefined} {...bind(project.id)}>{project.title}</Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Each year is a window: its numerals are cut out of that year's photos. */
export default function WorkYears() {
  return <div className="years photos-shell">{workYears.map(group => <Year key={group.year} {...group} />)}</div>;
}
