import { Fragment } from 'react';
import { Link } from 'react-router-dom';
import useActiveProject from './useActiveProject';
import { workProjects, workYears } from './workProjects';

/** The whole body of work, read as one sentence. Each clause opens its photo. */
export default function WorkSentence() {
  const { active, last, bind } = useActiveProject();
  return (
    <div className="sentence" data-active={active ? '' : undefined}>
      <div className="sentence-photos" aria-hidden="true">
        {workProjects.map(project => (
          <img key={project.id} src={project.large} alt="" decoding="async" data-shown={last === project.id ? '' : undefined}
            style={{ objectPosition: `${project.focus[0]}% ${project.focus[1]}%` }} />
        ))}
      </div>
      <p className="sentence-text">
        {workYears.map(({ year, projects }) => (
          <Fragment key={year}>
            <span className="sentence-join">In {year}, I </span>
            {projects.map((project, index) => {
              const final = index === projects.length - 1;
              return (
                <Fragment key={project.id}>
                  {final && index > 0 && <span className="sentence-join">and </span>}
                  <Link className="sentence-clause" to={project.href} state={{ fromWork: true }}
                    data-on={active === project.id ? '' : undefined} {...bind(project.id)}>
                    {project.clause.slice(0, project.clause.lastIndexOf(' ') + 1)}
                    {/* The last word holds on to its photo and punctuation. */}
                    <span className="sentence-end">
                      {project.clause.slice(project.clause.lastIndexOf(' ') + 1)}
                      <img className="sentence-chip" src={project.small} alt="" decoding="async" />
                      <span className="sentence-join">{final ? '.' : projects.length > 2 ? ',' : ''}</span>
                    </span>
                  </Link>{' '}
                </Fragment>
              );
            })}
          </Fragment>
        ))}
      </p>
    </div>
  );
}
