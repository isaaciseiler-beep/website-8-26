import { type PointerEvent, type RefObject, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useMotionValueEvent, useSpring } from 'framer-motion';
import { atCenter, offsetOnRoll, restAfter, softNotch, TURN } from '@/lib/workRoll';

/** Scroll distance from one name to the next, and the shorter one for a finger or a drag. */
const STEP = 200;
const DRAG_STEP = 64;
const PAUSE_MS = 120;
/** The same spring as the roll of projects. */
const SPRING = { stiffness: 210, damping: 29, restDelta: 0.0002, restSpeed: 0.0002 };

interface AgentRollProps { names: string[]; stage: RefObject<HTMLElement>; paused: boolean; reduced: boolean; onTurn: (index: number) => void }

/** The names turn past the line the command sits on. Scrolling, dragging, a click, and the arrow keys all turn the same roll. */
export default function AgentRoll({ names, stage, paused, reduced, onTurn }: AgentRollProps) {
  const count = names.length;
  const list = useRef<HTMLDivElement>(null);
  const rows = useRef<(HTMLButtonElement | null)[]>([]);
  const home = useRef(0);
  const [current, setCurrent] = useState(0);
  const position = useSpring(0, SPRING);

  const draw = useCallback((at: number) => {
    const root = list.current;
    if (!root) return;
    const radius = root.clientHeight / 2 - (parseFloat(getComputedStyle(root).getPropertyValue('--rim')) || 0);
    rows.current.forEach((row, index) => {
      if (!row) return;
      const away = offsetOnRoll(index, at, count);
      const angle = away * TURN(count);
      const facing = Math.max(0, Math.cos(angle));
      row.style.transform = `translate3d(0,${(Math.sin(angle) * radius).toFixed(2)}px,0) scaleY(${facing.toFixed(4)})`;
      row.style.setProperty('--facing', Math.max(0, (facing - 0.08) / 0.92).toFixed(3));
      row.style.setProperty('--near', Math.max(0, 1 - Math.abs(away) * 1.6).toFixed(3));
      row.style.pointerEvents = facing < 0.2 ? 'none' : '';
    });
    setCurrent(atCenter(at, count));
  }, [count]);
  useMotionValueEvent(position, 'change', draw);
  useLayoutEffect(() => {
    const root = list.current;
    if (!root) return;
    draw(position.get());
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(() => draw(position.get()));
    observer.observe(root);
    return () => observer.disconnect();
  }, [draw, position]);
  useEffect(() => { onTurn(current); }, [current, onTurn]);

  const goTo = useCallback((index: number) => {
    home.current = index;
    if (reduced) position.jump(index); else position.set(index);
  }, [position, reduced]);
  const toName = useCallback((index: number) => goTo(home.current + offsetOnRoll(index, home.current, count)), [count, goTo]);

  /** How far the scroll or the drag under way has turned the roll, in names. */
  const turn = useRef({ moved: 0, heading: 0, timer: 0 });
  const settle = useCallback(() => {
    const { moved, heading } = turn.current;
    window.clearTimeout(turn.current.timer);
    turn.current = { moved: 0, heading: 0, timer: 0 };
    goTo(home.current + restAfter(moved, heading));
  }, [goTo]);
  const push = useCallback((by: number) => {
    if (!by) return;
    turn.current.moved += by;
    turn.current.heading = Math.sign(by);
    if (!reduced) position.set(softNotch(home.current + turn.current.moved));
  }, [position, reduced]);

  useEffect(() => {
    const element = stage.current;
    if (!element || paused) return;
    const onWheel = (event: WheelEvent) => {
      if (event.ctrlKey) return;
      // A long conversation scrolls itself first.
      const log = (event.target as Element).closest('.terminal-session');
      if (log && log.scrollHeight > log.clientHeight + 1) return;
      event.preventDefault();
      push(event.deltaY * (event.deltaMode === 1 ? 32 : 1) / STEP);
      window.clearTimeout(turn.current.timer);
      turn.current.timer = window.setTimeout(settle, PAUSE_MS);
    };
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement;
      // At an empty prompt the arrows still turn the roll.
      if (target.closest('[role=dialog]') || target.matches('input,textarea') && (target as HTMLTextAreaElement).value) return;
      const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
      if (!step) return;
      event.preventDefault();
      goTo(home.current + step);
      if (target.closest('.terminal-names')) rows.current[atCenter(home.current, count)]?.focus({ preventScroll: true });
    };
    element.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('keydown', onKey);
    return () => { element.removeEventListener('wheel', onWheel); window.removeEventListener('keydown', onKey); window.clearTimeout(turn.current.timer); };
  }, [count, goTo, paused, push, settle, stage]);

  const drag = useRef({ y: 0, far: 0, on: false });
  const down = (event: PointerEvent) => { if (event.button === 0) drag.current = { y: event.clientY, far: 0, on: true }; };
  const move = (event: PointerEvent) => {
    const held = drag.current;
    if (!held.on) return;
    const by = held.y - event.clientY;
    held.y = event.clientY;
    held.far += Math.abs(by);
    if (held.far <= 4) return;
    if (!list.current!.hasPointerCapture(event.pointerId)) list.current!.setPointerCapture(event.pointerId);
    push(by / DRAG_STEP);
  };
  const up = () => { if (drag.current.on && drag.current.far > 4) settle(); drag.current.on = false; };

  return (
    <div ref={list} className="terminal-names" role="radiogroup" aria-label="Your agent" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
      {names.map((name, index) => (
        <button key={name} ref={element => { rows.current[index] = element; }} type="button" role="radio" aria-checked={index === current} tabIndex={index === current ? 0 : -1}
          onClick={() => { if (drag.current.far <= 4) toName(index); }}>
          <span>{name}</span><i aria-hidden="true" />
        </button>
      ))}
    </div>
  );
}
