import { type CSSProperties, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useMotionValueEvent, useSpring, type MotionStyle } from 'framer-motion';
import { ChevronRight } from 'lucide-react';
import { useMotionPreference } from '@/hooks/useMotionPreference';
import { showStoredPhoto, sizedPhoto } from '@/lib/photoSize';
import type { WorkRowData } from './workRows';

/** Critically damped: it eases in and out without overshoot, and a row that changes direction midway keeps its speed. */
const SPRING = { stiffness: 144, damping: 24, restDelta: 0.001, restSpeed: 0.001 };
/** Long enough for the picture flying back from its page to land. */
const LANDING_MS = 760;

const canHover = () => typeof window.matchMedia === 'function' && window.matchMedia('(hover: hover)').matches;

/** Title, photo, year. Pointing at the row stretches its photo to the right and turns the year into a chevron. */
export default function WorkRow({ project }: { project: WorkRowData }) {
  const reduced = useMotionPreference();
  // Coming back from this project, its picture lands on the open photo, which then closes.
  const [landing, setLanding] = useState(() => canHover() && document.querySelector<HTMLElement>('[data-project-id]')?.dataset.projectId === project.id);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const target = landing || hovered || focused ? 1 : 0;
  const open = useSpring(target, SPRING);
  const [closed, setClosed] = useState(target === 0);

  useMotionValueEvent(open, 'change', at => setClosed(at === 0));
  useEffect(() => {
    if (reduced) open.jump(target);
    else open.set(target);
  }, [open, reduced, target]);
  useEffect(() => {
    if (!landing) return;
    const timer = window.setTimeout(() => setLanding(false), LANDING_MS);
    return () => window.clearTimeout(timer);
  }, [landing]);

  return (
    <li>
      <Link
        className="work-item"
        to={project.href}
        state={{ fromWork: true }}
        draggable={false}
        onPointerEnter={event => setHovered(event.pointerType !== 'touch')}
        onPointerLeave={() => setHovered(false)}
        onFocus={event => setFocused(canHover() && event.currentTarget.matches(':focus-visible'))}
        onBlur={() => setFocused(false)}
      >
        <h2 className="work-item-title">{project.title}</h2>
        <motion.div className="work-item-stage" style={{ '--open': open } as MotionStyle}>
          <span className="work-photo" data-picture={project.id} data-closed={closed ? '' : undefined}>
            <span className="work-photo-window">
              <span className="work-photo-picture pulse-frame" style={{ '--focus': project.focus[0] } as CSSProperties}>
                <img src={sizedPhoto(project.image, 'card')} onError={event => showStoredPhoto(event.currentTarget, project.image)} style={{ objectPosition: project.focus.map(at => `${at * 100}%`).join(' ') }} alt="" decoding="async" draggable={false} />
              </span>
            </span>
          </span>
          <span className="work-item-year">{project.year}</span>
          <ChevronRight className="work-item-chevron" strokeWidth={1.65} aria-hidden="true" />
        </motion.div>
      </Link>
    </li>
  );
}
