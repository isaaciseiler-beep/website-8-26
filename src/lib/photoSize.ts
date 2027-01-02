/** Some photographs are stored as they left the camera, 6000 pixels wide. Vercel makes a copy that fits
 * the screen, as AVIF (WebP for older browsers), and keeps it close to the visitor. Widths and sources are listed in vercel.json. */
const STORED = /^https:\/\/pub-(?:9c24f6ce599b4e09bac5241fc8f8beb0|5f3b061447bb446f9d4529f2affeb05d|41d52824b0bb4f44898c39e1c3c63cb8|5c0f4d5b9b8b4bd6869b22a9a8099b3e|d64d861253704466b2766bacee500351)\.r2\.dev\/.+\.(?:jpe?g|png|webp)$/i;

const OWN = /^\/(?:project-images|ai-state-index)\/[\w-]+\.jpg$/;

/** How wide the picture itself is drawn, as a share of the window. A wide photo in a tall frame is drawn wider than its frame:
 * a 3:2 photo filling a 2:3 cover is drawn 2.25 times as wide as the cover. `two` is for windows with two columns of covers. */
const DRAWN = { cover: { phone: 1.1, two: 1.1, wide: .75 }, tile: { phone: 1.1, wide: .75 }, card: { phone: 1, wide: .65 }, row: { phone: .87, wide: .65 }, full: { phone: 1.5, wide: 1 }, note: { phone: .8, wide: .22 } };

export type PhotoPlace = keyof typeof DRAWN;
/** `end` follows the width in the address, and `widths` are the ones that exist. */
type Start = { address: string; share: Share; most: number; widths?: number[]; end?: string };
type Share = { phone: number; two?: number; wide: number };

/** The page's own HTML runs this too, before the site's code arrives, so it leans on nothing outside itself. */
export function photoWidth(share: Share, screen: number, density: number, most = 2560, made?: number[] | null) {
  const widths = made ?? [640, 1080, 1440, 1920, 2560];
  const needed = screen * (screen < 768 ? share.phone : screen < 1008 ? share.two ?? share.wide : share.wide) * Math.min(density || 1, 2);
  // A copy a little under the exact size looks the same and arrives sooner.
  return Math.min(most, widths.find(width => width >= needed * .85) ?? widths[widths.length - 1]);
}

/** Some photos are stored only 1086 pixels wide, about half what a sharp screen needs. The build enlarges and lightly sharpens
 * them (scripts/make-small-photo-copies.mjs), which looks crisper than letting the browser stretch them. */
export const smallCopy = (src: string) => {
  const id = STORED.test(src) && /\/([\w-]+)_1_105_c\.jpe?g$/i.exec(src)?.[1];
  return id || (src.endsWith("/capcomms/0ch.jpeg") ? "congress-group" : null);
};
export const SMALL_WIDTHS = [640, 1080, 2048];

/** For the build, which writes the first pictures into the page. */
export const photoStart = (src: string, place: PhotoPlace): Start | null =>
  // The site's own pictures have two copies beside them, made by scripts/make-picture-copies.mjs.
  OWN.test(src) ? { address: src.replace(/\.jpg$/, "-"), share: DRAWN[place], most: 1600, widths: [960, 1600], end: ".avif" }
  : smallCopy(src) ? { address: `/small-photos/${smallCopy(src)}-`, share: DRAWN[place], most: 2048, widths: SMALL_WIDTHS, end: ".avif" }
  : STORED.test(src) ? { address: `/_vercel/image?url=${encodeURIComponent(src)}&q=75&w=`, share: DRAWN[place], most: 2560 } : null;

/** Vercel can't resize a photo wider than 8192 pixels, and this one is 46 MB, so the site keeps its own copy. */
const TOO_BIG: Record<string, string> = { "https://pub-41d52824b0bb4f44898c39e1c3c63cb8.r2.dev/photos/image_8.jpg": "/photo-strip/27-l.jpg" };

/** The copy to ask for. The same photo in the same place always gets the same address, so preloading it counts. */
export function sizedPhoto(src: string, place: PhotoPlace) {
  if (typeof window === "undefined") return src;
  if (TOO_BIG[src]) return TOO_BIG[src];
  const start = photoStart(src, place);
  return start ? start.address + photoWidth(start.share, window.innerWidth, window.devicePixelRatio, start.most, start.widths) + (start.end ?? "") : src;
}

/** Falls back to the stored photo if a copy can't be made. */
export const showStoredPhoto = (image: HTMLImageElement, src: string) => { if (image.getAttribute("src") !== src) image.src = src; };
