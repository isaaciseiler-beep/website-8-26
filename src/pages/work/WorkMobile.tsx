import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useMotionPreference } from '@/hooks/useMotionPreference';
import useActiveProject from './useActiveProject';
import WorkPhoto from './WorkPhoto';
import { workProjects } from './workProjects';

/** One bar: a photo on one side, the rest of the mobile on the other. */
interface Bar { side: -1 | 1; photo: number; rest: number; photoThread: number; restThread: number }
interface Plan { height: number; hook: number; bars: Bar[] }

const WIDE: Plan = {
  height: 860, hook: 70, bars: [
    { side: -1, photo: 400, rest: 130, photoThread: 84, restThread: 80 },
    { side: 1, photo: 380, rest: 110, photoThread: 70, restThread: 120 },
    { side: -1, photo: 200, rest: 150, photoThread: 100, restThread: 100 },
    { side: 1, photo: 160, rest: 100, photoThread: 70, restThread: 180 },
    { side: -1, photo: 104, rest: 104, photoThread: 40, restThread: 84 },
  ],
};
const TALL: Plan = {
  height: 1440, hook: 40, bars: [
    { side: -1, photo: 106, rest: 40, photoThread: 56, restThread: 235 },
    { side: 1, photo: 76, rest: 40, photoThread: 56, restThread: 235 },
    { side: -1, photo: 100, rest: 40, photoThread: 56, restThread: 235 },
    { side: 1, photo: 76, rest: 40, photoThread: 56, restThread: 285 },
    { side: -1, photo: 88, rest: 88, photoThread: 56, restThread: 150 },
  ],
};
const HALF = 56;
const DIP = 0.115;

/**
 * A hanging mobile. Each bar is a lightly damped spring; looking at a photo
 * makes it heavier, so its side sinks and everything else finds a new balance.
 */
export default function WorkMobile() {
  const { active, bind } = useActiveProject();
  const reduced = useMotionPreference();
  const frame = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const heavy = useRef(-1);
  const wake = useRef<() => void>(() => {});

  useEffect(() => {
    heavy.current = workProjects.findIndex(project => project.id === active);
    wake.current();
  }, [active]);

  useEffect(() => {
    const node = frame.current;
    const board = canvas.current;
    const context = board?.getContext('2d');
    if (!node || !board || !context) return;
    const cards = [...node.querySelectorAll<HTMLElement>('[data-card]')];
    let plan = WIDE;
    let ratio = 1;
    let ink = '';
    let request = 0;
    let before = 0;
    let clock = 0;
    let visible = true;
    const angle = WIDE.bars.map(() => 0);
    const speed = WIDE.bars.map(() => 0);

    const place = () => {
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      context.clearRect(0, 0, board.width, board.height);
      context.strokeStyle = ink;
      const middle = node.clientWidth / 2;
      let x = middle + (plan === WIDE ? -30 : 0);
      let y = plan.hook;
      const thread = (x1: number, y1: number, x2: number, y2: number) => {
        context.globalAlpha = 0.45; context.lineWidth = 0.75;
        context.beginPath(); context.moveTo(x1, y1); context.lineTo(x2, y2); context.stroke();
      };
      const hang = (index: number, px: number, py: number, length: number) => {
        thread(px, py, px, py + length);
        cards[index].style.transform = `translate3d(${px - HALF}px,${py + length}px,0)`;
      };
      thread(x, 0, x, y);
      plan.bars.forEach((bar, index) => {
        const cos = Math.cos(angle[index]);
        const sin = Math.sin(angle[index]);
        const ax = x + bar.side * bar.photo * cos;
        const ay = y + bar.side * bar.photo * sin;
        const bx = x - bar.side * bar.rest * cos;
        const by = y - bar.side * bar.rest * sin;
        // A shallow bow, like bent wire.
        context.globalAlpha = 1; context.lineWidth = 1.5; context.lineCap = 'round';
        context.beginPath(); context.moveTo(ax, ay); context.quadraticCurveTo(x, y - 9, bx, by); context.stroke();
        hang(index, ax, ay, bar.photoThread);
        if (index === plan.bars.length - 1) hang(index + 1, bx, by, bar.restThread);
        else { thread(bx, by, bx, by + bar.restThread); x = bx; y = by + bar.restThread; }
      });
    };

    const step = (seconds: number) => {
      clock += seconds;
      plan.bars.forEach((bar, index) => {
        const air = Math.sin(clock * (0.42 + index * 0.07) + index * 1.9) * 0.011;
        const target = heavy.current;
        const pull = target < 0 || target < index ? 0 : target === index ? bar.side * DIP : -bar.side * DIP * 0.32;
        speed[index] += ((air + pull - angle[index]) * 9 - speed[index] * 2.5) * seconds;
        angle[index] += speed[index] * seconds;
      });
    };

    const tick = (now: number) => {
      // Fixed small steps keep the swing identical at any refresh rate.
      let rest = Math.min(0.05, (now - before) / 1000 || 0.016);
      before = now;
      while (rest > 0) { const slice = Math.min(rest, 1 / 240); step(slice); rest -= slice; }
      place();
      request = requestAnimationFrame(tick);
    };
    const settle = () => {
      plan.bars.forEach((bar, index) => {
        const target = heavy.current;
        angle[index] = target < 0 || target < index ? 0 : target === index ? bar.side * DIP : -bar.side * DIP * 0.32;
      });
      place();
    };
    const run = () => {
      cancelAnimationFrame(request);
      if (reduced) { settle(); return; }
      if (visible && !document.hidden) { before = performance.now(); request = requestAnimationFrame(tick); }
    };
    wake.current = () => { if (reduced) settle(); };

    const resize = () => {
      plan = node.clientWidth >= 900 ? WIDE : TALL;
      node.style.height = `${plan.height}px`;
      ratio = Math.min(2, window.devicePixelRatio || 1);
      board.width = Math.round(node.clientWidth * ratio);
      board.height = Math.round(plan.height * ratio);
      board.style.height = `${plan.height}px`;
      ink = getComputedStyle(node).color;
      place();
    };
    const size = new ResizeObserver(resize);
    size.observe(node);
    const theme = new MutationObserver(() => { ink = getComputedStyle(node).color; place(); });
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    const view = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; run(); });
    view.observe(node);
    document.addEventListener('visibilitychange', run);
    resize();
    run();
    return () => {
      cancelAnimationFrame(request);
      size.disconnect(); theme.disconnect(); view.disconnect();
      document.removeEventListener('visibilitychange', run);
    };
  }, [reduced]);

  return (
    <div className="mobile" ref={frame}>
      <canvas ref={canvas} aria-hidden="true" />
      {workProjects.map(project => (
        <Link key={project.id} className="mobile-card" data-card data-on={active === project.id ? '' : undefined} to={project.href} state={{ fromWork: true }} {...bind(project.id)}>
          <span className="mobile-photo"><WorkPhoto project={project} /></span>
          <h2>{project.title}</h2>
          <p>{parseInt(project.year)}</p>
        </Link>
      ))}
    </div>
  );
}
