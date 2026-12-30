/** Photographs are stored as they left the camera, some 6000 pixels wide and over 10 MB. Vercel makes a copy that fits
 * the screen, as WebP, and keeps it close to the visitor. Widths and sources are listed in vercel.json. */
const STORED = /^https:\/\/pub-(?:9c24f6ce599b4e09bac5241fc8f8beb0|5f3b061447bb446f9d4529f2affeb05d|41d52824b0bb4f44898c39e1c3c63cb8|5c0f4d5b9b8b4bd6869b22a9a8099b3e|d64d861253704466b2766bacee500351)\.r2\.dev\/.+\.(?:jpe?g|png|webp)$/i;

/** How wide the picture itself is drawn, as a share of the window. A wide photo in a tall frame is drawn wider than its frame. */
const DRAWN = { cover: { phone: 1.1, wide: .5 }, tile: { phone: 1.1, wide: .75 }, card: { phone: 1, wide: .65 }, full: { phone: 1.5, wide: 1 }, note: { phone: .8, wide: .22 } };

export type PhotoPlace = keyof typeof DRAWN;

/** The page's own HTML runs this too, before the site's code arrives, so it leans on nothing outside itself. */
export function photoWidth(share: { phone: number; wide: number }, screen: number, density: number) {
  const needed = screen * (screen < 768 ? share.phone : share.wide) * Math.min(density || 1, 2);
  // A copy a little under the exact size looks the same and arrives sooner.
  return [640, 1080, 1440, 1920].find(width => width >= needed * .85) ?? 2560;
}

/** For the build, which writes the first pictures into the page. */
export const photoStart = (src: string, place: PhotoPlace) => STORED.test(src) ? { address: `/_vercel/image?url=${encodeURIComponent(src)}&q=80&w=`, share: DRAWN[place] } : null;

/** The copy to ask for. The same photo in the same place always gets the same address, so preloading it counts. */
export function sizedPhoto(src: string, place: PhotoPlace) {
  const start = typeof window === "undefined" ? null : photoStart(src, place);
  return start ? start.address + photoWidth(start.share, window.innerWidth, window.devicePixelRatio) : src;
}

/** Falls back to the stored photo if a copy can't be made. */
export const showStoredPhoto = (image: HTMLImageElement, src: string) => { if (image.src !== src) image.src = src; };
