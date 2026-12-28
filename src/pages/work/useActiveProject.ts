import { useCallback, useEffect, useRef, useState, type FocusEvent, type PointerEvent } from 'react';

/**
 * One active project, by pointer or keyboard. Leaving waits a moment so that
 * crossing the gap between two links never flashes the resting state.
 * `last` keeps the most recent project so its photo can stay up while it fades.
 */
export default function useActiveProject(initial: string | null = null) {
  const [active, setActive] = useState<string | null>(initial);
  const [last, setLast] = useState<string | null>(initial);
  const timer = useRef<number>();

  const show = useCallback((id: string) => {
    window.clearTimeout(timer.current);
    setActive(id);
    setLast(id);
  }, []);
  const clear = useCallback(() => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setActive(null), 110);
  }, []);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const bind = useCallback((id: string) => ({
    onPointerEnter: (event: PointerEvent) => { if (event.pointerType !== 'touch') show(id); },
    onPointerLeave: (event: PointerEvent) => { if (event.pointerType !== 'touch') clear(); },
    onFocus: (event: FocusEvent) => { if (event.currentTarget.matches(':focus-visible')) show(id); },
    onBlur: clear,
  }), [clear, show]);

  return { active, last, show, bind };
}
