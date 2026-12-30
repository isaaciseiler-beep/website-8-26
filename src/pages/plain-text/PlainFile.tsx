import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type MouseEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { FileBlock } from './FileBlock';
import type { Entry } from './entries';
import type { Block } from './parse';

/** document: all of it, one way or the other. point: the passage under the pointer. */
export type Way = 'document' | 'point';
type Spot = { top: number; bottom: number };

const touch = () => matchMedia('(hover: none)').matches;
const NONE: ReadonlySet<number> = new Set();

/** The file, and which of it is set in type right now. */
export function PlainFile({ blocks, way, reading, entries, onLine }: { blocks: Block[]; way: Way; reading: boolean; entries: Map<number, Entry>; onLine: (index: number | null) => void }) {
  const root = useRef<HTMLDivElement>(null);
  const spots = useRef<Spot[]>([]);
  const navigate = useNavigate();
  const [width, setWidth] = useState(0);
  const [on, setOn] = useState<ReadonlySet<number>>(NONE);
  const pointed = useRef<number | null>(null);
  const focused = useRef<number | null>(null);
  const report = useRef(onLine);
  report.current = onLine;

  // Heights never change, so every place is read once per width.
  useLayoutEffect(() => {
    const element = root.current!;
    const measure = () => {
      const top = element.getBoundingClientRect().top + scrollY;
      const base = element.offsetTop;
      spots.current = Array.from(element.children, child => {
        const { offsetTop, offsetHeight } = child as HTMLElement;
        return { top: top + offsetTop - base, bottom: top + offsetTop - base + offsetHeight };
      });
      setWidth(element.clientWidth);
    };
    const watcher = new ResizeObserver(measure);
    watcher.observe(element);
    return () => watcher.disconnect();
  }, [blocks]);

  const update = useCallback(() => {
    // Drawn well ahead of the window, so nothing is seen changing as it scrolls in.
    const ahead = way === 'document' ? innerHeight * 1.5 : 80;
    const view = [scrollY - ahead, scrollY + innerHeight + ahead];
    const room = document.documentElement.scrollHeight - innerHeight;
    // The line being read. Near the end it slides down the window, so the last parts get their turn.
    const start = way === 'document' ? 140 : innerHeight * .5;
    const line = scrollY + start + (innerHeight - start - 60) * Math.max(0, 1 - (room - scrollY) / (innerHeight * .5));
    const centre = () => {
      let best = 0;
      spots.current.forEach((spot, index) => { if (spot.top <= line) best = index; });
      return best;
    };
    let lead: number | null = focused.current ?? pointed.current;
    let has = (index: number) => lead !== null && blocks[index].group === blocks[lead].group;
    if (way === 'document') { lead = centre(); has = () => reading; }
    else if (lead === null && touch()) lead = centre();
    if (way === 'point' && !getSelection()?.isCollapsed && root.current?.contains(getSelection()!.anchorNode)) { lead = null; has = () => false; }
    const next = new Set<number>();
    spots.current.forEach((spot, index) => { if (spot.bottom > view[0] && spot.top < view[1] && has(index)) next.add(index); });
    setOn(current => current.size === next.size && [...next].every(index => current.has(index)) ? current : next);
    report.current(lead);
  }, [blocks, way, reading]);

  useEffect(() => { update(); }, [update, width]);
  useEffect(() => {
    let frame = 0;
    const soon = () => { frame ||= requestAnimationFrame(() => { frame = 0; update(); }); };
    addEventListener('scroll', soon, { passive: true });
    // Selecting text puts the file back, so what you see selected is what you copy.
    document.addEventListener('selectionchange', soon);
    // The rest of the site can't be selected, so pressing there wouldn't let go of a selection by itself.
    const release = () => { const held = getSelection(); if (held && !held.isCollapsed && root.current?.contains(held.anchorNode)) held.removeAllRanges(); };
    document.addEventListener('pointerdown', release);
    return () => { document.removeEventListener('pointerdown', release); cancelAnimationFrame(frame); removeEventListener('scroll', soon); document.removeEventListener('selectionchange', soon); };
  }, [update]);

  // A short rest before anything changes, so crossing the page doesn't stir all of it.
  const rest = useRef(0);
  useEffect(() => () => clearTimeout(rest.current), []);
  const point = (target: EventTarget | null) => {
    const found = (target as HTMLElement | null)?.closest?.<HTMLElement>('.file-block');
    const index = found ? Number(found.dataset.index) : null;
    clearTimeout(rest.current);
    rest.current = window.setTimeout(() => { pointed.current = index; update(); }, index === null ? 160 : 60);
  };
  const follow = (event: MouseEvent) => {
    const link = (event.target as HTMLElement).closest('a');
    if (!link || event.metaKey || event.ctrlKey || event.shiftKey || link.origin !== location.origin || /\.\w+$/.test(link.pathname)) return;
    event.preventDefault();
    navigate(link.pathname + link.search + link.hash);
  };
  const file = useMemo(() => blocks.map((block, index) => <FileBlock key={index} block={block} index={index} on={on.has(index)} width={width} travels={way === 'point'} entry={way === 'document' ? entries.get(index) : undefined} />), [blocks, on, width, way, entries]);
  return (
    <div ref={root} className="file" data-way={way}
      onPointerOver={event => { if (event.pointerType === 'mouse') point(event.target); }}
      onPointerLeave={event => { if (event.pointerType === 'mouse') point(null); }}
      onFocus={event => { focused.current = event.target.matches(':focus-visible') ? Number(event.target.closest<HTMLElement>('.file-block')?.dataset.index) : null; update(); }}
      onBlur={() => { focused.current = null; update(); }}
      onClick={follow}
      onCopy={event => {
        const selection = getSelection();
        if (!selection?.rangeCount) return;
        const held = selection.getRangeAt(0).cloneContents();
        held.querySelectorAll('.file-set, .file-copy').forEach(layer => layer.remove());
        event.clipboardData.setData('text/plain', held.textContent ?? '');
        event.preventDefault();
      }}>
      {file}
    </div>
  );
}
