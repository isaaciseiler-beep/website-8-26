import { useCallback, useEffect, useRef, useState, type FocusEvent, type PointerEvent } from 'react';

/** One active project, by mouse or keyboard. Leaving waits a beat so small gaps never flicker. */
export default function useActiveProject() {
  const [active, setActive] = useState<string | null>(null);
  const timer = useRef<number>();
  const show = useCallback((id: string | null) => {
    window.clearTimeout(timer.current);
    setActive(id);
  }, []);
  const clear = useCallback(() => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setActive(null), 90);
  }, []);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const bind = useCallback((id: string) => ({
    onPointerEnter: (event: PointerEvent) => { if (event.pointerType !== 'touch') show(id); },
    onPointerLeave: (event: PointerEvent) => { if (event.pointerType !== 'touch') clear(); },
    onFocus: (event: FocusEvent) => { if (event.currentTarget.matches(':focus-visible')) show(id); },
    onBlur: clear,
  }), [clear, show]);
  return { active, show, bind };
}
