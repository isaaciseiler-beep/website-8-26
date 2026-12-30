const PERIOD = 3600;
/** The band leans 14 degrees, so a frame lower down the page meets it a little later. */
const LEAN = Math.tan(14 * Math.PI / 180);
const seen = new WeakSet<HTMLElement>();

/** ?slow on a preview or local address holds every picture back, to look at the loading state. ?slow=hold never lets go. */
const slow = typeof window === 'undefined' || !/(^|\.)(vercel\.app|localhost)$|^127\./.test(window.location.hostname) ? null
  : new URLSearchParams(window.location.search).get('slow');

/** Leaves the panel in place while the picture fades in over it, then clears it. */
export function arrive(frame: HTMLElement | null) {
  if (!frame?.classList.contains('loading-frame') || frame.dataset.held !== undefined) return;
  frame.dataset.arriving = '';
  window.setTimeout(() => { delete frame.dataset.arriving; }, 800);
}

/** Tells a frame where it sits in the window and how far the light has come, so neighbors share one light. */
export function prepareFrame(frame: HTMLElement) {
  if (seen.has(frame)) return;
  seen.add(frame);
  const { left, top, height } = frame.getBoundingClientRect();
  frame.style.setProperty('--window-x', `${Math.round(-left - (top + height / 2 - window.innerHeight / 2) * LEAN)}px`);
  frame.style.setProperty('--since', `${-Math.round(performance.now() % PERIOD)}ms`);
  if (slow === null) return;
  frame.dataset.held = '';
  if (slow !== 'hold') window.setTimeout(() => { delete frame.dataset.held; arrive(frame); }, 4000 + Math.random() * 2000);
}
