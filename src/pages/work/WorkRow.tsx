import { type CSSProperties, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useSpring, type MotionStyle } from 'framer-motion';
import { ChevronRight } from 'lucide-react';
import { useMotionPreference } from '@/hooks/useMotionPreference';
import { showStoredPhoto, sizedPhoto } from '@/lib/photoSize';
import type { WorkRowData } from './workRows';

/** Critically damped: it eases in and out without overshoot, and a row that changes direction midway keeps its speed. */
const SPRING = { stiffness: 144, damping: 24, restDelta: 0.001, restSpeed: 0.001 };

const canHover = () => typeof window.matchMedia === 'function' && window.matchMedia('(hover: hover)').matches;

/** Title, photo, year. Pointing at the row stretches its photo to the right and turns the year into a chevron. */
export default function WorkRow({ project, focus = project.focus }: { project: WorkRowData; focus?: [number, number] }) {
  const reduced = useMotionPreference();
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const target = hovered || focused ? 1 : 0;
  const open = useSpring(0, SPRING);

  useEffect(() => {
    if (reduced) open.jump(target);
    else open.set(target);
  }, [open, reduced, target]);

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
          <span className="work-photo">
            <span className="work-photo-window">
              <span className="work-photo-picture loading-frame" style={{ '--focus': focus[0] } as CSSProperties}>
                <img src={sizedPhoto(project.image, 'card')} onError={event => showStoredPhoto(event.currentTarget, project.image)} style={{ objectPosition: focus.map(at => `${at * 100}%`).join(' ') }} alt="" decoding="async" draggable={false} />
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
