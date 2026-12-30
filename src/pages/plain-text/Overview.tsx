import { useEffect, useRef, type PointerEvent } from 'react';
import type { Block } from './parse';

type Row = { text: string; group: number; loud: boolean };
type Area = { x: number; y: number; width: number; height: number };

/** Lays the file out in columns at the largest size that still fits it all. */
function layOut(blocks: Block[], width: number, height: number) {
  const columns = Math.max(3, Math.round(width / 120));
  const gap = 12;
  const measure = (width - gap * (columns - 1)) / columns;
  const wrap = (size: number) => {
    const limit = Math.floor(measure / (size * .602));
    const rows: Row[] = [];
    for (const block of blocks) {
      for (const source of block.source.split('\n')) {
        let line = '';
        const push = () => { rows.push({ text: line, group: block.group, loud: block.kind === 'title' || block.kind === 'heading' }); line = ''; };
        for (let word of source.split(' ')) {
          if (line && line.length + word.length + 1 > limit) push();
          while (word.length > limit) { line = word.slice(0, limit); push(); word = word.slice(limit); }
          line = line ? `${line} ${word}` : word;
        }
        push();
      }
      for (let blank = 0; blank < block.blanks; blank += 1) rows.push({ text: '', group: block.group, loud: false });
    }
    return rows;
  };
  let [low, high] = [.8, 6];
  for (let step = 0; step < 14; step += 1) {
    const size = (low + high) / 2;
    if (Math.ceil(wrap(size).length / columns) * size * 1.5 <= height) low = size; else high = size;
  }
  const rows = wrap(low);
  const deep = Math.ceil(rows.length / columns);
  const areas = new Map<number, Area[]>();
  const placed = rows.map((row, index) => {
    const x = Math.floor(index / deep) * (measure + gap);
    const y = index % deep * low * 1.5;
    const list = areas.get(row.group) ?? [];
    const last = list[list.length - 1];
    if (last && last.x === x) last.height = y + low * 1.5 - last.y; else list.push({ x, y, width: measure, height: low * 1.5 });
    areas.set(row.group, list);
    return { ...row, x, y };
  });
  return { rows: placed, areas, size: low, gap };
}

/** Every word of the site at once. Pointing lights a passage and clicking goes to it. */
export function Overview({ blocks, lit, onPoint, onPick }: { blocks: Block[]; lit: number | null; onPoint: (group: number | null) => void; onPick: (group: number) => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const layout = useRef<ReturnType<typeof layOut>>();
  const wanted = useRef(lit);
  const wake = useRef(() => {});
  wanted.current = lit;
  useEffect(() => { wake.current(); }, [lit]);

  useEffect(() => {
    const element = canvas.current!;
    const context = element.getContext('2d')!;
    const sheet = document.createElement('canvas');
    const glow = new Map<number, number>();
    let frame = 0;
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const draw = () => {
      const { areas } = layout.current!;
      const scale = devicePixelRatio;
      const dark = document.documentElement.classList.contains('dark');
      context.clearRect(0, 0, element.width, element.height);
      context.globalAlpha = dark ? .56 : .6;
      context.drawImage(sheet, 0, 0);
      for (const [group, amount] of glow) for (const area of areas.get(group) ?? []) {
        const [x, y, width, height] = [area.x, area.y, area.width, area.height].map(value => Math.round(value * scale));
        if (!width || !height) continue;
        context.globalAlpha = amount;
        context.drawImage(sheet, x, y, width, height, x, y, width, height);
      }
    };
    const ease = () => {
      frame = 0;
      if (!layout.current) return;
      const target = wanted.current;
      if (target !== null && !glow.has(target)) glow.set(target, 0);
      let moving = false;
      for (const [group, amount] of glow) {
        const to = group === target ? 1 : 0;
        const next = still || Math.abs(to - amount) < .01 ? to : amount + (to - amount) * .16;
        if (next !== to) moving = true;
        if (next || to) glow.set(group, next); else glow.delete(group);
      }
      draw();
      if (moving) frame = requestAnimationFrame(ease);
    };
    wake.current = () => { frame ||= requestAnimationFrame(ease); };
    const build = () => {
      const { clientWidth: width, clientHeight: height } = element;
      if (!width || !height) return;
      const scale = devicePixelRatio;
      const made = layout.current = layOut(blocks, width, height);
      for (const each of [element, sheet]) { each.width = Math.round(width * scale); each.height = Math.round(height * scale); }
      const pen = sheet.getContext('2d')!;
      pen.scale(scale, scale);
      pen.textBaseline = 'top';
      const ink = getComputedStyle(element).color;
      for (const row of made.rows) {
        pen.fillStyle = ink;
        pen.globalAlpha = row.loud ? 1 : .72;
        pen.font = `${row.loud ? 700 : 400} ${made.size}px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`;
        pen.fillText(row.text, row.x, row.y);
      }
      wake.current();
    };
    const size = new ResizeObserver(build);
    size.observe(element);
    const theme = new MutationObserver(build);
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => { cancelAnimationFrame(frame); size.disconnect(); theme.disconnect(); };
  }, [blocks]);

  const under = (event: PointerEvent) => {
    const box = canvas.current!.getBoundingClientRect();
    const [x, y] = [event.clientX - box.left, event.clientY - box.top];
    for (const [group, areas] of layout.current?.areas ?? []) {
      if (areas.some(area => x >= area.x - 6 && x < area.x + area.width + 6 && y >= area.y && y < area.y + area.height)) return group;
    }
    return null;
  };
  return <canvas ref={canvas} className="file-overview" aria-hidden="true"
    onPointerMove={event => { if (event.pointerType === 'mouse') onPoint(under(event)); }} onPointerLeave={() => onPoint(null)}
    onPointerUp={event => { const group = under(event); if (group !== null) onPick(group); }} />;
}
