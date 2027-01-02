import { type CSSProperties, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useSpring, type MotionStyle } from 'framer-motion';
import { ChevronRight } from 'lucide-react';
import PointerCover from '@/components/PointerCover';
import { useMotionPreference } from '@/hooks/useMotionPreference';
import { showStoredPhoto, sizedPhoto } from '@/lib/photoSize';
import { SITE_CARD_ENTRY } from '@/lib/siteCard.mjs';
import type { WorkRowData } from './workRows';

/** Critically damped: it eases in and out without overshoot, and a row that changes direction midway keeps its speed. */
const SPRING = { stiffness: 144, damping: 24, restDelta: 0.001, restSpeed: 0.001 };

const canHover = () => typeof window.matchMedia === 'function' && window.matchMedia('(hover: hover)').matches;

/** Title, year, photo. Pointing at the row stretches its photo to the left and brings a chevron in after the year. */
export default function WorkRow({ project }: { project: WorkRowData }) {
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
    <motion.li style={{ '--open': open } as MotionStyle}>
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
        <div className="work-item-words">
          <h2 className="work-item-title">{project.title}</h2>
          <span className="work-item-space"> </span>
          <span className="work-item-year">{project.year}<ChevronRight className="work-item-chevron" strokeWidth={2.1} aria-hidden="true" /></span>
        </div>
        <span className="work-photo">
          <span className="work-photo-window">
            <span className="work-photo-picture loading-frame" style={{ '--focus': project.focus[0], '--focus-phone': project.focus[2] ?? project.focus[0] } as CSSProperties}>
              <img src={sizedPhoto(project.image, 'card')} onError={event => showStoredPhoto(event.currentTarget, project.image)} style={{ objectPosition: project.focus.slice(0, 2).map(at => `${at * 100}%`).join(' ') }} alt="" decoding="async" draggable={false} />
              {project.id === SITE_CARD_ENTRY.id && <PointerCover />}
            </span>
          </span>
        </span>
      </Link>
    </motion.li>
  );
}
