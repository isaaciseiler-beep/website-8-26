import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { animate, motionValue } from 'framer-motion';
import { useMotionPreference } from '@/hooks/useMotionPreference';
import { FIGURE_HEIGHT, FIGURE_WIDTH, figures, type Figure } from './countedFigures';
import useActiveProject from './useActiveProject';
import { workProjects } from './workProjects';

const SPRING = { type: 'spring' as const, stiffness: 34, damping: 11.7, restDelta: 0.0005, restSpeed: 0.0005 };
const STAGGER = 0.35;
const mix = (from: number, to: number, amount: number) => from + (to - from) * amount;

function draw(canvas: HTMLCanvasElement, figure: Figure, progress: number) {
  const context = canvas.getContext('2d');
  if (!context) return;
  const scale = canvas.width / FIGURE_WIDTH;
  context.setTransform(scale, 0, 0, scale, 0, 0);
  context.clearRect(0, 0, FIGURE_WIDTH, FIGURE_HEIGHT);
  const ink = getComputedStyle(canvas).color;
  context.fillStyle = ink;
  context.strokeStyle = ink;
  if (figure.tick) {
    context.globalAlpha = 0.35 * Math.max(0, progress * 2 - 1);
    context.lineWidth = 1;
    context.beginPath();
    context.moveTo(figure.tick, 24);
    context.lineTo(figure.tick, FIGURE_HEIGHT - 12);
    context.stroke();
  }
  const count = figure.rest.length;
  figure.rest.forEach((from, index) => {
    const to = figure.active[index];
    // Each dot sets off a little after the last. Position depends only on
    // progress, so turning back midway retraces the same path.
    const local = Math.min(1, Math.max(0, progress * (1 + STAGGER) - index / count * STAGGER));
    const amount = local * local * (3 - 2 * local);
    const bend = Math.sin(amount * Math.PI) * 0.12;
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const radius = mix(from.r, to.r, amount);
    const open = mix(from.open ?? 0, to.open ?? 0, amount);
    context.globalAlpha = mix(from.alpha ?? 1, to.alpha ?? 1, amount);
    context.beginPath();
    if (open > 0.001) {
      // A filled dot hollows out into a ring.
      const line = mix(radius, 1.5, open);
      context.lineWidth = line;
      context.arc(from.x + dx * amount - dy * bend, from.y + dy * amount + dx * bend, radius - line / 2, 0, Math.PI * 2);
      context.stroke();
    } else {
      context.arc(from.x + dx * amount - dy * bend, from.y + dy * amount + dx * bend, radius, 0, Math.PI * 2);
      context.fill();
    }
  });
}

function Dots({ figure, active }: { figure: Figure; active: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const reduced = useMotionPreference();
  const [progress] = useState(() => motionValue(0));

  useEffect(() => {
    const node = canvas.current;
    if (!node) return;
    const paint = () => draw(node, figure, progress.get());
    const resize = () => {
      const ratio = Math.min(3, window.devicePixelRatio || 1);
      node.width = Math.round(node.clientWidth * ratio);
      node.height = Math.round(node.clientHeight * ratio);
      paint();
    };
    const size = new ResizeObserver(resize);
    size.observe(node);
    const theme = new MutationObserver(paint);
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    const stop = progress.on('change', paint);
    return () => { size.disconnect(); theme.disconnect(); stop(); };
  }, [figure, progress]);

  useEffect(() => {
    if (reduced) progress.jump(active ? 1 : 0);
    else animate(progress, active ? 1 : 0, SPRING);
  }, [active, progress, reduced]);

  return <canvas ref={canvas} className="counted-figure" aria-hidden="true" />;
}

/** Every project drawn as a true count. Look closer and the dots explain themselves. */
export default function WorkCounted() {
  const { active, show, bind } = useActiveProject();
  const list = useRef<HTMLUListElement>(null);

  // Without a mouse, whichever project reaches the middle of the screen performs.
  useEffect(() => {
    if (!list.current || !window.matchMedia('(hover:none)').matches) return;
    const observer = new IntersectionObserver(entries => entries.forEach(entry => {
      if (entry.isIntersecting) show((entry.target as HTMLElement).dataset.project ?? null);
    }), { rootMargin: '-42% 0px -42% 0px' });
    list.current.querySelectorAll('[data-project]').forEach(node => observer.observe(node));
    return () => observer.disconnect();
  }, [show]);

  return (
    <ul className="counted photos-shell" ref={list}>
      {workProjects.map(project => {
        const figure = figures[project.id];
        return (
          <li key={project.id} data-project={project.id}>
            <Link to={project.href} state={{ fromWork: true }} data-on={active === project.id ? '' : undefined} {...bind(project.id)}>
              {figure && <Dots figure={figure} active={active === project.id} />}
              <h2>{project.title}</h2>
              <p className="counted-line"><span>{parseInt(project.year)}</span><span>{figure?.note}</span></p>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
