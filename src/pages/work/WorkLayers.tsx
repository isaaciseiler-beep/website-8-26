import { useLayoutEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { animate, motion, motionValue, useTransform, type MotionValue } from 'framer-motion';
import { useMotionPreference } from '@/hooks/useMotionPreference';
import useActiveProject from './useActiveProject';
import { workProjects, type WorkProject } from './workProjects';

// Critically damped, so a layer never overshoots; retargeting keeps its speed.
const SPRING = { type: 'spring' as const, stiffness: 90, damping: 19, restDelta: 0.05, restSpeed: 0.05 };
const COUNT = workProjects.length;
const HEADER = 56;
// Share of the page each layer keeps while another one is open.
const THIN = 0.1;
const OPEN = 1 - THIN * (COUNT - 1);

/** Top edge of each layer, plus the page bottom, for the open layer (or none). */
const edges = (height: number, open: number) => {
  const room = height - HEADER;
  const share = (index: number) => open < 0 ? 1 / COUNT : index === open ? OPEN : THIN;
  const tops = [0];
  for (let index = 0, sum = HEADER; index < COUNT; index++) tops.push(sum += share(index) * room);
  return tops.map(Math.round);
};

interface LayerProps { project: WorkProject; size: { width: number; height: number }; next: MotionValue<number>; top: MotionValue<number>; opened: boolean; dim: boolean; bind: object; onTouch: () => void }

function Layer({ project, size, next, top, opened, dim, bind, onTouch }: LayerProps) {
  const touch = useRef(false);
  const tallest = OPEN * (size.height - HEADER) + HEADER + 1;
  const imageHeight = Math.max(size.width * 0.5625, tallest);
  const visible = useTransform(() => next.get() - top.get());
  // Keep the subject just above the middle of whatever part of the layer is showing.
  const imageY = useTransform(visible, value => Math.min(0, Math.max(value - imageHeight, value * 0.42 - imageHeight * project.focus[1] / 100)));
  const captionY = useTransform(visible, value => value - 160);
  return (
    <motion.li className="layer" style={{ y: top, height: tallest }}>
      <Link to={project.href} state={{ fromWork: true }} {...bind}
        onPointerDown={event => { touch.current = event.pointerType === 'touch'; }}
        onClick={event => { if (touch.current && !opened) { event.preventDefault(); onTouch(); } }}>
        <motion.img src={project.large} alt="" decoding="async" draggable={false} style={{ y: imageY, height: imageHeight, objectPosition: `${project.focus[0]}% ${project.focus[1]}%` }} />
        <span className="layer-dim" data-on={dim ? '' : undefined} />
        <motion.span className="layer-caption" style={{ y: captionY }}>
          <span className="layer-title">{project.title}</span>
          <span className="layer-year">{parseInt(project.year)}</span>
        </motion.span>
      </Link>
    </motion.li>
  );
}

/** Photos settle like strata, newest on top. Opening one presses the rest thin. */
export default function WorkLayers() {
  const frame = useRef<HTMLUListElement>(null);
  const reduced = useMotionPreference();
  const [touch] = useState(() => window.matchMedia('(hover:none)').matches);
  const { active, show, bind } = useActiveProject(touch ? workProjects[0].id : null);
  const open = workProjects.findIndex(project => project.id === active);
  const [size, setSize] = useState({ width: 0, height: 0 });

  useLayoutEffect(() => {
    const node = frame.current;
    if (!node) return;
    const measure = () => setSize({ width: node.clientWidth, height: node.clientHeight });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  // One value per edge; every layer reads the two edges it sits between.
  const [tops] = useState(() => Array.from({ length: COUNT + 1 }, () => motionValue(0)));
  const measured = useRef(0);
  useLayoutEffect(() => {
    if (!size.height) return;
    const targets = edges(size.height, open);
    const jump = reduced || measured.current !== size.height;
    measured.current = size.height;
    if (jump) { tops.forEach((top, index) => top.jump(targets[index])); return; }
    tops.forEach((top, index) => animate(top, targets[index], SPRING));
  }, [open, reduced, size.height, tops]);

  return (
    <ul className="layers" ref={frame}>
      {size.height > 0 && workProjects.map((project, index) => (
        <Layer key={project.id} project={project} size={size} top={tops[index]} next={tops[index + 1]}
          opened={open === index} dim={open >= 0 && open !== index} bind={touch ? {} : bind(project.id)} onTouch={() => show(project.id)} />
      ))}
    </ul>
  );
}
