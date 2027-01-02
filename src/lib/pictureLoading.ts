const seen = new WeakSet<HTMLElement>();

/** ?slow on a preview or local address holds every picture back, to look at the loading state. ?slow=hold never lets go. */
const slow = typeof window === 'undefined' || !/(^|\.)(vercel\.app|localhost)$|^127\./.test(window.location.hostname) ? null
  : new URLSearchParams(window.location.search).get('slow');

const slowed = new WeakSet<HTMLElement>();
const shownEmpty = new WeakSet<HTMLElement>();
const frameOf = (image: HTMLImageElement) => {
  const frame = image.parentElement;
  // An album cover's later pictures play over the first one, and never load on a block.
  return frame?.classList.contains('loading-frame') && frame.querySelector(':scope > img') === image ? frame : null;
};

/** Hides the picture until it is decoded, then fades it in, however it is drawn elsewhere. If its block hasn't had time to show,
 * it is marked quick, so the block never flashes. */
export async function arrive(image: HTMLImageElement) {
  const frame = frameOf(image);
  if (!frame || slowed.has(frame)) return;
  const kind = +getComputedStyle(frame, '::before').opacity > 0 ? '' : 'quick';
  frame.dataset.held = kind;
  await Promise.race([image.decode?.().catch(() => {}), new Promise(resolve => window.setTimeout(resolve, 500))]);
  frame.dataset.arriving = kind;
  delete frame.dataset.held;
  window.setTimeout(() => { delete frame.dataset.arriving; }, 260);
}

/** A record's block shows before its cover is known, so even a cached cover arrives over it. */
export const followsBlock = (image: HTMLImageElement) => { const frame = frameOf(image); return Boolean(frame && shownEmpty.has(frame)); };

/** Numbers new frames along each row, and one later for each row down, so the pulse moves across them. */
export function prepareFrames(frames: Iterable<HTMLElement>) {
  const fresh = [...frames].filter(frame => !seen.has(frame)).map(frame => ({ frame, box: frame.getBoundingClientRect() }));
  fresh.sort((a, b) => a.box.top - b.box.top || a.box.left - b.box.left);
  let row = -1, column = 0, top = NaN;
  for (const { frame, box } of fresh) {
    if (Math.abs(box.top - top) < 2) column++;
    else { row++; column = 0; top = box.top; }
    // The pulse repeats after 20 steps, so counting further would only make a block wait.
    const order = (row + column) % 20;
    seen.add(frame);
    if (frame.matches('.crate-cover:empty')) shownEmpty.add(frame);
    frame.style.setProperty('--order', String(order));
    if (slow !== null) hold(frame, order);
  }
}

function hold(frame: HTMLElement, order: number) {
  slowed.add(frame);
  frame.dataset.held = '';
  if (slow === 'hold') return;
  window.setTimeout(() => {
    slowed.delete(frame);
    const image = frame.querySelector<HTMLImageElement>(':scope > img');
    if (image?.dataset.imageState === 'ready') void arrive(image);
    else delete frame.dataset.held;
  }, 5000 + order * 100);
}
