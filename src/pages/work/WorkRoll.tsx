import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link, useNavigationType } from 'react-router-dom';
import { useMotionValueEvent, useSpring } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { workRows } from './workRows';
import './work-roll.css';

const COUNT = workRows.length;
/** Scroll distance from one project to the next. */
const STEP = 220;
/** Scroll room on each side of the resting point. It refills every time the roll settles. */
const ROOM = STEP * COUNT * 6;
/** Degrees between neighbours. Together the projects exactly fill the half of the roll that faces
    you, so one always turns out of sight as it comes back around, and the roll has no ends. */
const TURN = 180 / COUNT;
/** How far past a project a scroll must go before the roll carries on to the next one. */
const COMMIT = 0.14;
/** Quiet time that counts as the end of a scroll. */
const PAUSE_MS = 120;
// Critically damped: it glides into place without bouncing, and keeps its speed when the scroll reverses.
const SPRING = { stiffness: 210, damping: 29, restDelta: 0.0002, restSpeed: 0.0002 };

const wrap = (index: number) => ((index % COUNT) + COUNT) % COUNT;
/** Signed distance from the center, the short way around. */
const offset = (index: number, at: number) => wrap(index - at + COUNT / 2) - COUNT / 2;
const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));
/** A soft notch: the roll lingers as each project reaches the center, then moves on. */
const notch = (progress: number) => progress - Math.sin(progress * 2 * Math.PI) * 0.1;

/** Where the roll was left, so coming back from a project returns to it. */
let lastSeen = 0;

/**
 * The photo holds still in the middle of the screen while titles and years turn past it.
 * The page scrolls natively and only supplies a position. Everything on screen is a pure
 * function of one spring that follows it, so reversing retraces the same path.
 */
export default function WorkRoll({ paused }: { paused: boolean }) {
  const stage = useRef<HTMLDivElement>(null);
  const home = useRef(0);
  const returning = useNavigationType() === 'POP';
  const [current, setCurrent] = useState(0);
  const position = useSpring(0, SPRING);

  const draw = useCallback((at: number) => {
    const root = stage.current;
    if (!root) return;
    const radius = root.clientHeight * 0.43;
    root.toggleAttribute('data-still', Math.abs(at - Math.round(at)) < 0.03);
    root.querySelectorAll<HTMLElement>('[data-turn]').forEach(element => {
      const away = offset(Number(element.dataset.turn), at);
      const angle = away * TURN * Math.PI / 180;
      const facing = Math.max(0, Math.cos(angle));
      const centered = clamp(1 - Math.abs(away) * 1.6, 0, 1);
      element.style.transform = `translate3d(0,${(Math.sin(angle) * radius).toFixed(2)}px,0) scaleY(${facing.toFixed(4)})`;
      element.style.opacity = (0.66 * clamp((facing - 0.08) / 0.92, 0, 1) + 0.34 * centered).toFixed(3);
      element.style.pointerEvents = facing < 0.3 ? 'none' : '';
    });
    // The next photo rides up over the current one, which drifts away more slowly underneath.
    const under = Math.floor(at);
    const progress = at - under;
    root.querySelectorAll<HTMLElement>('[data-photo]').forEach(element => {
      const index = Number(element.dataset.photo);
      const arriving = index === wrap(under + 1);
      element.style.visibility = index === wrap(under) || (arriving && progress > 0) ? 'visible' : 'hidden';
      element.style.zIndex = arriving ? '1' : '0';
      element.style.transform = `translate3d(0,${arriving ? ((1 - progress) * 100).toFixed(3) : 0}%,0)`;
      (element.firstElementChild as HTMLElement).style.transform = `translate3d(0,${((arriving ? progress - 1 : 0) * 70 - (arriving ? 0 : progress) * 30).toFixed(3)}%,0)`;
    });
    lastSeen = wrap(Math.round(at));
    setCurrent(lastSeen);
  }, []);

  /** Puts the page back in the middle of its scroll room. Nothing on screen moves. */
  const refill = useCallback(() => {
    if (Math.abs(window.scrollY - ROOM) > 0.5) window.scrollTo({ top: ROOM, behavior: 'instant' as ScrollBehavior });
  }, []);
  const moved = useCallback(() => (window.scrollY - ROOM) / STEP, []);

  const goTo = useCallback((index: number) => {
    home.current = index;
    refill();
    position.set(index);
  }, [position, refill]);

  useLayoutEffect(() => {
    home.current = returning ? lastSeen : 0;
    position.jump(home.current);
    draw(home.current);
    const redraw = () => draw(position.get());
    const observer = new ResizeObserver(redraw);
    if (stage.current) observer.observe(stage.current);
    return () => observer.disconnect();
    // Only the way the page was first reached matters.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draw, position]);

  useMotionValueEvent(position, 'change', draw);

  useEffect(() => {
    let timer = 0;
    let frame = 0;
    let last = window.scrollY;
    let heading = 0;
    let touching = false;
    // Finish the turn in the direction it was last heading.
    const settle = () => {
      const distance = moved();
      const below = Math.floor(distance);
      const past = distance - below;
      const forward = heading >= 0 ? past > COMMIT : past >= 1 - COMMIT;
      heading = 0;
      goTo(home.current + below + (forward ? 1 : 0));
    };
    // A short pause ends the scroll. A finger still resting on the screen does not.
    const wait = () => {
      window.clearTimeout(timer);
      if (!touching) timer = window.setTimeout(settle, PAUSE_MS);
    };
    const follow = () => {
      if (Math.abs(window.scrollY - last) > 0.5) heading = Math.sign(window.scrollY - last);
      last = window.scrollY;
      position.set(notch(home.current + moved()));
      wait();
    };
    const onTouch = (event: TouchEvent) => { touching = event.touches.length > 0; wait(); };
    const listen = () => {
      last = window.scrollY;
      window.addEventListener('scroll', follow, { passive: true });
      for (const type of ['touchstart', 'touchend', 'touchcancel'] as const) window.addEventListener(type, onTouch, { passive: true });
    };
    // The router and browser place a new page first; start from the middle after they have.
    refill();
    frame = requestAnimationFrame(() => { frame = requestAnimationFrame(() => { refill(); frame = requestAnimationFrame(listen); }); });
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(timer);
      window.removeEventListener('scroll', follow);
      for (const type of ['touchstart', 'touchend', 'touchcancel'] as const) window.removeEventListener(type, onTouch);
    };
  }, [goTo, moved, position, refill]);

  // The page has no real top or bottom here, so its scrollbar would only mislead.
  useEffect(() => {
    document.documentElement.classList.add('roll-open');
    return () => document.documentElement.classList.remove('roll-open');
  }, []);

  const toProject = useCallback((index: number) => goTo(Math.round(position.get()) + Math.round(offset(index, Math.round(position.get())))), [goTo, position]);

  useEffect(() => {
    if (paused) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return;
      if ((event.target as HTMLElement).closest('input,textarea,select,button,[contenteditable=true],[role=dialog]')) return;
      const next = { ArrowDown: home.current + 1, PageDown: home.current + 1, ' ': home.current + (event.shiftKey ? -1 : 1), ArrowUp: home.current - 1, PageUp: home.current - 1 }[event.key];
      const jump = { Home: 0, End: COUNT - 1 }[event.key];
      if (next === undefined && jump === undefined) return;
      event.preventDefault();
      if (next === undefined) toProject(jump!);
      else goTo(next);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [goTo, paused, toProject]);

  return (
    <div className="roll" style={{ height: `calc(100svh + ${ROOM * 2}px)` }}>
      <div ref={stage} className="roll-stage photos-shell">
        <div className="roll-grid">
          <Link className="roll-photo" to={workRows[current].href} state={{ fromWork: true }} tabIndex={-1} aria-hidden="true" draggable={false}>
            {workRows.map((project, index) => (
              <span key={project.id} className="roll-layer" data-photo={index}>
                <span className="work-photo-picture roll-picture"><img src={project.photo} data-project={project.id} alt="" decoding="async" draggable={false} /></span>
              </span>
            ))}
          </Link>
          <ul>
            {workRows.map((project, index) => (
              <li key={project.id} data-current={index === current ? '' : undefined}>
                <Link
                  to={project.href}
                  state={{ fromWork: true }}
                  onFocus={event => { if (event.currentTarget.matches(':focus-visible')) toProject(index); }}
                >
                  <span className="roll-title"><h2 data-turn={index}>{project.title}</h2></span>
                  <span className="roll-end"><span className="roll-year" data-turn={index}>{project.year}</span></span>
                </Link>
              </li>
            ))}
          </ul>
          <ArrowRight className="roll-arrow" strokeWidth={1.5} aria-hidden="true" />
        </div>
      </div>
    </div>
  );
}
