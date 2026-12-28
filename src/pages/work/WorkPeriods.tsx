import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent, type RefObject } from 'react';
import { Link } from 'react-router-dom';
import { motion, useSpring, type MotionStyle } from 'framer-motion';
import { useMotionPreference } from '@/hooks/useMotionPreference';
import WorkPhoto from './WorkPhoto';
import { workProjects } from './workProjects';

export type PeriodLayout = 'circle' | 'axis' | 'stair';
/** Where a full stop sits in the list, and where it sits inside the photo it opens into. */
interface Stop { x: number; y: number; ox: number; oy: number; shared: boolean }

const OPEN = { stiffness: 80, damping: 18, restDelta: 0.0005, restSpeed: 0.0005 };
const EDGE = 24;
/** Where photos share a frame, the old one waits until the new one has covered it. */
const COVERED_MS = 520;
const LAST = workProjects.length - 1;

/** Offsets ignore transforms, so titles that have moved aside still measure true. */
function offsetWithin(element: HTMLElement, root: HTMLElement) {
  let x = 0;
  let y = 0;
  for (let node: HTMLElement | null = element; node && node !== root; node = node.offsetParent as HTMLElement | null) {
    x += node.offsetLeft;
    y += node.offsetTop;
  }
  return { x, y };
}

function useStops(list: RefObject<HTMLUListElement>) {
  const [stops, setStops] = useState<Stop[]>([]);
  useLayoutEffect(() => {
    const root = list.current;
    if (!root) return;
    const measure = () => {
      const frame = root.querySelector<HTMLElement>('.period-frame')!;
      const dot = root.querySelector<HTMLElement>('.period-dot')!.offsetWidth;
      const shared = getComputedStyle(frame).position === 'absolute' && getComputedStyle(frame).visibility === 'visible';
      const frameAt = offsetWithin(frame, root);
      const left = root.getBoundingClientRect().left;
      const up = getComputedStyle(root).getPropertyValue('--opens').trim() === 'up';
      setStops(Array.from(root.querySelectorAll<HTMLElement>('.period-dot'), element => {
        const { x, y } = offsetWithin(element, root);
        if (shared) return { x, y, ox: x - frameAt.x, oy: y - frameAt.y, shared };
        // Near the right edge, the photo slides left just enough to stay on screen.
        const over = Math.max(0, left + x + frame.offsetWidth + EDGE - document.documentElement.clientWidth);
        return { x, y, ox: over, oy: up ? frame.offsetHeight - dot : 0, shared };
      }));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(root);
    void document.fonts?.ready.then(measure);
    return () => observer.disconnect();
  }, [list]);
  return stops;
}

/** Without a mouse, scrolling moves a reading line down the titles and opens the one it crosses. */
function useReadingLine(show: (index: number) => void) {
  useEffect(() => {
    if (!window.matchMedia('(hover: none)').matches) return;
    let frame = 0;
    const read = () => {
      frame = 0;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      if (max > 0) show(Math.min(LAST, Math.floor(Math.max(0, window.scrollY / max) * (LAST + 1))));
    };
    const queue = () => { frame ||= requestAnimationFrame(read); };
    window.addEventListener('scroll', queue, { passive: true });
    return () => { window.removeEventListener('scroll', queue); cancelAnimationFrame(frame); };
  }, [show]);
}

function Period({ index, stop, active, side, rank }: { index: number; stop: Stop; active: boolean; side?: string; rank: number }) {
  const reduced = useMotionPreference();
  const open = useSpring(0, OPEN);
  useEffect(() => {
    if (reduced) { open.jump(active ? 1 : 0); return; }
    if (active || !stop.shared) { open.set(active ? 1 : 0); return; }
    const timer = window.setTimeout(() => open.set(0), COVERED_MS);
    return () => window.clearTimeout(timer);
  }, [active, open, reduced, stop.shared]);
  const project = workProjects[index];
  return (
    <span className="period-row" data-side={side} data-on={active ? '' : undefined} style={{ zIndex: rank }} aria-hidden="true">
      <motion.span className="period" style={{ left: stop.x, top: stop.y, '--open': open, '--ox': `${stop.ox}px`, '--oy': `${stop.oy}px` } as MotionStyle}>
        <Link className="period-window" to={project.href} state={{ fromWork: true }} tabIndex={-1} draggable={false}><WorkPhoto project={project} /></Link>
      </motion.span>
    </span>
  );
}

/**
 * Every title ends in a full stop, and the full stop opens into the photograph.
 * One is always open: the newest first, then whichever was looked at last.
 */
export default function WorkPeriods({ layout }: { layout: PeriodLayout }) {
  const list = useRef<HTMLUListElement>(null);
  // Titles in the order they were last opened, so the newest photo is always on top.
  const [opened, setOpened] = useState<number[]>([]);
  const active = opened.length ? opened[opened.length - 1] : null;
  const show = useCallback((index: number) => setOpened(list => list[list.length - 1] === index ? list : [...list.filter(item => item !== index), index]), []);
  const stops = useStops(list);
  useReadingLine(show);
  useEffect(() => {
    const timer = window.setTimeout(() => setOpened(list => list.length ? list : [0]), 500);
    return () => window.clearTimeout(timer);
  }, []);
  const sideOf = (index: number) => active === null || index === active ? undefined : index < active ? 'above' : 'below';

  return (
    <div className={`periods-page photos-shell periods-${layout}`}>
      <ul ref={list} className="periods">
        {workProjects.map((project, index) => {
          const words = project.title.split(' ');
          const end = words.pop();
          // Even steps from -1 at the first title to 1 at the last.
          const step = (index / LAST) * 2 - 1;
          return (
            <li key={project.id} data-side={sideOf(index)} style={{ '--i': index, '--step': step } as CSSProperties}>
              <Link
                to={project.href}
                state={{ fromWork: true }}
                onPointerEnter={(event: PointerEvent) => { if (event.pointerType !== 'touch') show(index); }}
                onFocus={event => { if (event.currentTarget.matches(':focus-visible')) show(index); }}
              >
                <h2>{words.join(' ')} <span className="period-end">{end}<span className="period-dot" /></span></h2>
              </Link>
            </li>
          );
        })}
        <li className="period-layer" role="presentation">
          <span className="period-frame" />
          {stops.map((stop, index) => <Period key={workProjects[index].id} index={index} stop={stop} active={index === active} side={sideOf(index)} rank={opened.indexOf(index) + 1} />)}
        </li>
      </ul>
    </div>
  );
}
