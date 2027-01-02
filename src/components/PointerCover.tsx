import { useEffect, useRef } from 'react';
import { useMotionPreference } from '@/hooks/useMotionPreference';
import { startPointers } from '@/lib/pointers';
import './pointer-cover.css';

/** The site card's cover, awake: laid over its picture, the photos turn to face the visitor's pointer.
 * It starts only once the page has loaded and is idle. With motion off, the picture is all there is. */
export default function PointerCover() {
  const still = useMotionPreference();
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (still) return;
    let stop = () => {}, idle = 0, timer = 0;
    const start = () => { stop = startPointers(canvas.current!, false, true); };
    const settle = () => {
      if (typeof window.requestIdleCallback === 'function') idle = window.requestIdleCallback(start, { timeout: 1500 });
      else timer = window.setTimeout(start, 300);
    };
    if (document.readyState === 'complete') settle();
    else window.addEventListener('load', settle, { once: true });
    return () => {
      window.removeEventListener('load', settle);
      if (idle) window.cancelIdleCallback(idle);
      window.clearTimeout(timer);
      stop();
    };
  }, [still]);

  return <canvas ref={canvas} className="pointer-cover" aria-hidden="true" />;
}
