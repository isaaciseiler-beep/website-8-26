import { type ReactNode, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useMotionPreference } from "@/hooks/useMotionPreference";
import { albumPhotos, albums, featuredPhotos } from "@/lib/photoAlbums";
import { fadeNames, openAt } from "@/lib/photoFade";
import { sizedPhoto } from "@/lib/photoSize";

/** One photo from every place, in the order their names are listed.
   The number is how far across the photo the frame sits, in percent. */
const PICKS: [id: string, across: number][] = [["22", 0], ["26", 100], ["15", 20], ["31", 50], ["13", 40], ["11", 20], ["43", 0], ["33", 10], ["32", 40], ["28", 20], ["42", 10], ["british-columbia/1651174A", 75], ["03", 60], ["01", 50], ["Indonesia/EDAAD852", 50], ["38", 80], ["Japan/D988EE3F", 50], ["41", 30], ["02", 5]];
/** Most have a copy made for the homepage. The rest come from their album, sized to fit. */
export const PHOTOS = PICKS.flatMap(([id, across]) => {
  const made = featuredPhotos.find(({ large }) => large.endsWith(`/${id}-l.jpg`));
  if (made) return [{ ...made, across }];
  const album = albums.find(({ folder }) => id.startsWith(`${folder}/`));
  const photo = album && albumPhotos(album).find(src => src.includes(`/${id}`));
  return album && photo ? [{ folder: album.folder, location: album.location, photo, small: photo, large: sizedPhoto(photo, "card"), across }] : [];
});
export const COUNT = PHOTOS.length;
/** How long the pointer rests on a place before its photo comes, in milliseconds. A quick pass goes straight to the last one. */
export const REST = 70;
export const albumOf = (index: number) => ({ to: `/photos?album=${encodeURIComponent(PHOTOS[index].folder)}`, state: { lead: PHOTOS[index].photo } });

/** Where it was left, so coming back from an album finds the same photo. */
const kept = { index: 2 };
export const useKept = () => { const [start] = useState(() => kept.index); return [start, useCallback((index: number) => { kept.index = index; }, [])] as const; };

/** Turns one of many into another by moving a single whole's worth of opacity between them. `write` gets the shares. */
export function useFade(to: number, rate: number, write: (shares: number[]) => void) {
  const reduced = useMotionPreference();
  const fade = useRef({ lead: openAt(to, COUNT), shown: openAt(to, COUNT) });
  useLayoutEffect(() => {
    const land = () => { fade.current = { lead: openAt(to, COUNT), shown: openAt(to, COUNT) }; };
    if (reduced) land();
    write(fade.current.shown);
    if (fade.current.shown[to] === 1) return;
    let last = performance.now(), frame = 0;
    const step = (now: number) => {
      fade.current = fadeNames(fade.current, to, Math.min(.034, Math.max(0, now - last) / 1000), rate);
      last = now;
      if (fade.current.shown[to] > .998) land(); else frame = requestAnimationFrame(step);
      write(fade.current.shown);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [rate, reduced, to, write]);
}

/** All the photos, one on top of the other and out of sight until drawn. They arrive a screen ahead, the open one first. `ready` says when one can be shown, so a photo never appears blank. */
export function usePile(start: number) {
  const frame = useRef<HTMLDivElement>(null);
  const images = useRef<(HTMLImageElement | null)[]>([]);
  const waiting = useRef<{ index: number; then: () => void } | null>(null);
  const [near, setNear] = useState(false);
  const [first, setFirst] = useState(false);
  const [plain, setPlain] = useState<ReadonlySet<number>>(() => new Set());
  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") { setNear(true); return; }
    const observer = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) { setNear(true); observer.disconnect(); } }, { rootMargin: "120% 0px" });
    observer.observe(frame.current!);
    return () => observer.disconnect();
  }, []);
  const loaded = (index: number) => { const image = images.current[index]; return Boolean(image?.complete && image.naturalWidth); };
  /** Unpacks a photo ahead of time. Left to the moment it appears, a large one can hold up the page for a quarter of a second. */
  const unpack = useCallback((index: number) => { const image = images.current[index]; return image?.decode && loaded(index) ? image.decode().catch(() => {}) : Promise.resolve(); }, []);
  /** Runs `then` once the photo is there and unpacked. Asking for another one drops this. */
  const whenReady = useCallback((index: number, then: () => void) => {
    const mine = waiting.current = { index, then };
    if (loaded(index)) void unpack(index).then(() => { if (waiting.current === mine) { waiting.current = null; then(); } });
  }, [unpack]);
  const arrived = (index: number) => {
    if (index === start) setFirst(true);
    images.current[index]!.dataset.loaded = "";
    if (waiting.current?.index === index) whenReady(index, waiting.current.then);
  };
  const pile: ReactNode = near && PHOTOS.map(({ folder, large, photo, across }, index) => (index === start || first) && (
    <img key={folder} ref={node => { images.current[index] = node; }} src={plain.has(index) ? large : sizedPhoto(photo ?? large, "card")} alt="" decoding="async" draggable={false}
      style={{ objectPosition: `${across}% 50%`, visibility: index === start ? "visible" : "hidden" }} {...(index === start ? {} : { fetchpriority: "low" })}
      onLoad={() => arrived(index)} onError={() => { if (index === start) setFirst(true); setPlain(known => new Set(known).add(index)); }} />
  ));
  return { frame, images, pile, unpack, whenReady };
}
