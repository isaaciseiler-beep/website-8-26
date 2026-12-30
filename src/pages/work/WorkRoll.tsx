import { type MouseEvent, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigationType } from 'react-router-dom';
import { useMotionValueEvent, useSpring } from 'framer-motion';
import { ChevronRight } from 'lucide-react';
import { showStoredPhoto, sizedPhoto } from '@/lib/photoSize';
import { atCenter, offsetOnRoll, restAfter, softNotch, TURN } from '@/lib/workRoll';
import { workRows } from './workRows';
import './work-roll.css';

const COUNT = workRows.length;
/** Scroll distance from one project to the next. */
const STEP = 220;
/** Scroll room on each side of the resting point. It refills every time the roll settles. */
const ROOM = STEP * COUNT * 6;
/** Quiet time that counts as the end of a scroll. */
const PAUSE_MS = 120;
/** How long a project rests before the question box takes it up. */
const DWELL_MS = 240;
/** Critically damped: it glides into place without bouncing, and keeps its speed when the scroll reverses. */
const SPRING = { stiffness: 210, damping: 29, restDelta: 0.0002, restSpeed: 0.0002 };

/** Where the roll was left, so coming back returns to it. */
let lastSeen = 0;

/**
 * The photo holds still in the middle of the window while titles and years turn past it.
 * The page scrolls natively and only supplies a position. Everything on screen is a pure
 * function of one spring that follows it, so reversing retraces the same path.
 */
export default function WorkRoll({ paused, onRest }: { paused: boolean; onRest: (index: number) => void }) {
  const stage = useRef<HTMLDivElement>(null);
  const rows = useRef<(HTMLAnchorElement | null)[]>([]);
  const photos = useRef<(HTMLSpanElement | null)[]>([]);
  const restoring = useNavigationType() === 'POP';
  const { state } = useLocation();
  const [start] = useState(() => {
    // The page being left is still here, so the roll opens on the project it was about.
    const from = document.querySelector<HTMLElement>('[data-project-id]')?.dataset.projectId;
    const index = workRows.findIndex(({ id }) => id === from);
    return index >= 0 ? index : restoring || state?.restoreWork ? lastSeen : 0;
  });
  /** How far the roll's rim stays from the top and bottom of the window, from the stylesheet. */
  const rim = useRef(24);
  const home = useRef(start);
  const [current, setCurrent] = useState(start);
  const position = useSpring(start, SPRING);

  const draw = useCallback((at: number) => {
    const root = stage.current;
    if (!root) return;
    const radius = root.clientHeight / 2 - rim.current;
    root.toggleAttribute('data-still', Math.abs(at - Math.round(at)) < 0.03);
    rows.current.forEach((row, index) => {
      if (!row) return;
      const away = offsetOnRoll(index, at, COUNT);
      const angle = away * TURN(COUNT);
      const facing = Math.max(0, Math.cos(angle));
      row.style.transform = `translate3d(0,${(Math.sin(angle) * radius).toFixed(2)}px,0) scaleY(${facing.toFixed(4)})`;
      row.style.setProperty('--facing', Math.max(0, (facing - 0.08) / 0.92).toFixed(3));
      row.style.setProperty('--near', Math.max(0, 1 - Math.abs(away) * 1.6).toFixed(3));
      row.style.pointerEvents = facing < 0.3 ? 'none' : '';
    });
    // The next photo rides up over the current one, which drifts away more slowly underneath.
    const under = Math.floor(at);
    const progress = at - under;
    photos.current.forEach((photo, index) => {
      if (!photo) return;
      const arriving = index === atCenter(under + 1, COUNT);
      photo.style.visibility = index === atCenter(under, COUNT) || (arriving && progress > 0) ? 'visible' : 'hidden';
      photo.style.zIndex = arriving ? '1' : '0';
      photo.style.transform = `translate3d(0,${arriving ? ((1 - progress) * 100).toFixed(3) : 0}%,0)`;
      (photo.firstElementChild as HTMLElement).style.transform = `translate3d(0,${(arriving ? (progress - 1) * 70 : progress * -30).toFixed(3)}%,0)`;
    });
    lastSeen = atCenter(at, COUNT);
    setCurrent(lastSeen);
  }, []);

  /** Puts the page back in the middle of its scroll room. Nothing on screen moves. */
  const refill = useCallback(() => {
    if (Math.abs(window.scrollY - ROOM) > 0.5) window.scrollTo({ top: ROOM, behavior: 'instant' });
  }, []);
  const moved = useCallback(() => (window.scrollY - ROOM) / STEP, []);
  const goTo = useCallback((index: number) => {
    home.current = index;
    refill();
    position.set(index);
  }, [position, refill]);
  /** Turns to a project the short way around. */
  const toProject = useCallback((index: number) => {
    const at = Math.round(position.get());
    goTo(at + offsetOnRoll(index, at, COUNT));
  }, [goTo, position]);

  useLayoutEffect(() => {
    const element = stage.current;
    if (!element) return;
    const measure = () => {
      rim.current = parseFloat(getComputedStyle(element).getPropertyValue('--rim')) || 24;
      draw(position.get());
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [draw, position]);
  useMotionValueEvent(position, 'change', draw);

  const arrived = useRef(false);
  useEffect(() => {
    const timer = window.setTimeout(() => onRest(current), arrived.current ? DWELL_MS : 0);
    arrived.current = true;
    return () => window.clearTimeout(timer);
  }, [current, onRest]);

  // A layout effect, so it lets go of the scroll before the next page is placed.
  useLayoutEffect(() => {
    let timer = 0;
    let frame = 0;
    let last = 0;
    let heading = 0;
    let touching = false;
    // Finish the turn in the direction it was last heading.
    const settle = () => {
      const rest = restAfter(moved(), heading);
      heading = 0;
      goTo(home.current + rest);
    };
    // A short pause ends the scroll. A finger still resting on the screen does not.
    const wait = () => {
      window.clearTimeout(timer);
      if (!touching) timer = window.setTimeout(settle, PAUSE_MS);
    };
    const follow = () => {
      if (Math.abs(window.scrollY - last) > 0.5) heading = Math.sign(window.scrollY - last);
      last = window.scrollY;
      position.set(softNotch(home.current + moved()));
      wait();
    };
    const onTouch = (event: TouchEvent) => { touching = event.touches.length > 0; wait(); };
    const touches = ['touchstart', 'touchend', 'touchcancel'] as const;
    // The site places every new page at its top first. This one starts from the middle, before a picture lands on it.
    window.addEventListener('site-page-ready', refill, { once: true });
    refill();
    const listen = () => {
      refill();
      last = window.scrollY;
      window.addEventListener('scroll', follow, { passive: true });
      touches.forEach(type => window.addEventListener(type, onTouch, { passive: true }));
    };
    frame = requestAnimationFrame(() => { refill(); frame = requestAnimationFrame(listen); });
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(timer);
      window.removeEventListener('site-page-ready', refill);
      window.removeEventListener('scroll', follow);
      touches.forEach(type => window.removeEventListener(type, onTouch));
    };
  }, [goTo, moved, position, refill]);

  // The roll has no top or bottom, so a scrollbar would only mislead.
  useEffect(() => {
    document.documentElement.classList.add('roll-open');
    return () => document.documentElement.classList.remove('roll-open');
  }, []);

  useEffect(() => {
    if (paused) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return;
      if ((event.target as HTMLElement).closest?.('input,textarea,select,button,[contenteditable=true],[role=dialog]')) return;
      const step = { ArrowDown: 1, PageDown: 1, ' ': event.shiftKey ? -1 : 1, ArrowUp: -1, PageUp: -1 }[event.key];
      const end = { Home: 0, End: COUNT - 1 }[event.key];
      if (step === undefined && end === undefined) return;
      event.preventDefault();
      if (step !== undefined) goTo(home.current + step);
      else toProject(end!);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [goTo, paused, toProject]);

  /** A title away from the center comes to the center. The one already there opens. Keys and new tabs always open. */
  const click = (event: MouseEvent, index: number) => {
    if (index === current || event.detail === 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    toProject(index);
  };

  return (
    <div className="roll" style={{ height: `calc(100svh + ${ROOM * 2}px)` }}>
      <div ref={stage} className="roll-stage">
        <ul>
          {workRows.map((project, index) => (
            <li key={project.id} data-current={index === current ? '' : undefined}>
              <Link ref={element => { rows.current[index] = element; }} className="roll-row" to={project.href} state={{ fromWork: true }} draggable={false}
                onClick={event => click(event, index)} onFocus={event => { if (event.currentTarget.matches(':focus-visible')) toProject(index); }}>
                <h2>{project.title}</h2>
                <span className="roll-line" aria-hidden="true" />
                <span className="roll-year">{project.year}</span>
              </Link>
            </li>
          ))}
        </ul>
        <Link className="roll-photo" to={workRows[current].href} state={{ fromWork: true }} tabIndex={-1} aria-hidden="true" draggable={false}>
          {workRows.map((project, index) => (
            <span key={project.id} ref={element => { photos.current[index] = element; }} className="roll-layer">
              <span className="roll-picture" data-picture={index === current ? project.id : undefined}>
                <img src={sizedPhoto(project.image, 'card')} onError={event => showStoredPhoto(event.currentTarget, project.image)} style={{ objectPosition: project.focus }} alt="" decoding="async" draggable={false} />
              </span>
            </span>
          ))}
        </Link>
        <ChevronRight className="roll-chevron" strokeWidth={1.65} aria-hidden="true" />
      </div>
    </div>
  );
}
