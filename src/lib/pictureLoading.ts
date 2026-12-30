const PERIOD = 3600;
/** The band leans 14 degrees, so a frame lower down the page meets it a little later. */
const LEAN = Math.tan(14 * Math.PI / 180);
const seen = new WeakSet<HTMLElement>();

/** ?slow on a preview or local address holds every picture back, to look at the loading state. ?slow=hold never lets go. */
const slow = typeof window === 'undefined' || !/(^|\.)(vercel\.app|localhost)$|^127\./.test(window.location.hostname) ? null
  : new URLSearchParams(window.location.search).get('slow');

const slowed = new WeakSet<HTMLElement>();
const shownEmpty = new WeakSet<HTMLElement>();
const frameOf = (image: HTMLImageElement) => {
  const frame = image.parentElement;
  // An album cover's later pictures play over the first one, and never load on a panel.
  return frame?.classList.contains('loading-frame') && frame.querySelector(':scope > img') === image ? frame : null;
};

/** Once the panel has shown, its picture always fades in over it, however that picture is drawn elsewhere.
 * It stays hidden until it is decoded, so it can't appear partway through the fade. */
export async function arrive(image: HTMLImageElement) {
  const frame = frameOf(image);
  if (!frame || slowed.has(frame)) return;
  frame.dataset.held = '';
  await Promise.race([image.decode?.().catch(() => {}), new Promise(resolve => window.setTimeout(resolve, 500))]);
  frame.dataset.arriving = '';
  delete frame.dataset.held;
  window.setTimeout(() => { delete frame.dataset.arriving; }, 800);
}

/** A record's panel shows before its cover is known, so even a cached cover arrives over it. */
export const followsPanel = (image: HTMLImageElement) => { const frame = frameOf(image); return Boolean(frame && shownEmpty.has(frame)); };

/** Tells a frame where it sits in the window and how far the light has come, so neighbors share one light. */
export function prepareFrame(frame: HTMLElement) {
  if (seen.has(frame)) return;
  seen.add(frame);
  if (frame.matches('.crate-cover:empty')) shownEmpty.add(frame);
  const { left, top, height } = frame.getBoundingClientRect();
  frame.style.setProperty('--window-x', `${Math.round(-left - (top + height / 2 - window.innerHeight / 2) * LEAN)}px`);
  frame.style.setProperty('--since', `${-Math.round(performance.now() % PERIOD)}ms`);
  if (slow === null) return;
  slowed.add(frame);
  frame.dataset.held = '';
  if (slow === 'hold') return;
  window.setTimeout(() => {
    slowed.delete(frame);
    const image = frame.querySelector<HTMLImageElement>(':scope > img');
    if (image?.dataset.imageState === 'ready') void arrive(image);
    else delete frame.dataset.held;
  }, 4000 + Math.random() * 2000);
}
