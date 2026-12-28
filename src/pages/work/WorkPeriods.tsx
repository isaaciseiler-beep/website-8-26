import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion, useSpring, type MotionStyle } from 'framer-motion';
import { useMotionPreference } from '@/hooks/useMotionPreference';
import useActiveProject from './useActiveProject';
import WorkPhoto from './WorkPhoto';
import { workProjects, type WorkProject } from './workProjects';

function Period({ project, active }: { project: WorkProject; active: boolean }) {
  const reduced = useMotionPreference();
  const open = useSpring(0, { stiffness: 90, damping: 19, restDelta: 0.0005, restSpeed: 0.0005 });
  useEffect(() => {
    if (reduced) open.jump(active ? 1 : 0);
    else open.set(active ? 1 : 0);
  }, [active, open, reduced]);
  return (
    <motion.span className="period" style={{ '--open': open, '--stop': project.color } as MotionStyle} aria-hidden="true">
      <span className="period-window"><WorkPhoto project={project} /></span>
    </motion.span>
  );
}

/** Six quiet sentences. The full stop at the end of each one is its photograph. */
export default function WorkPeriods() {
  const { active, bind } = useActiveProject();
  return (
    <ul className="periods photos-shell" data-active={active ? '' : undefined}>
      {workProjects.map(project => {
        const words = project.title.split(' ');
        const end = words.pop();
        return (
          <li key={project.id} data-on={active === project.id ? '' : undefined}>
            <Link to={project.href} state={{ fromWork: true }} {...bind(project.id)}>
              <h2>{words.join(' ')} <span className="period-end">{end}<Period project={project} active={active === project.id} /></span></h2>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
