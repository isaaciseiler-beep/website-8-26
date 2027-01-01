import MotionSurface from "@/components/MotionSurface";
import { motionReduced, useMotionPreference as useReducedMotion } from "@/hooks/useMotionPreference";
import { type CSSProperties, type PointerEvent as ReactPointerEvent, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { motion, AnimatePresence, usePresence } from "framer-motion";
import * as Dialog from "@radix-ui/react-dialog";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { preloadImage } from "@/lib/imagePreload";
import { showStoredPhoto, sizedPhoto } from "@/lib/photoSize";
import { MOTION_DURATION, MOTION_EASE_ENTER } from "@/lib/motion";
import CornerClose from "@/components/CornerClose";
import { createFlight } from "@/lib/pictureFlight";

const EASE = MOTION_EASE_ENTER;

interface PhotoPreviewProps {
  images: string[];
  currentIndex: number | null;
  onClose: () => void;
  onNavigate: (index: number) => void;
}

const tileFor = (index: number) => document.querySelector<HTMLElement>(`[data-photo="${index}"]`);
/** A place that is partly in view stays where it is, so the page never jumps. */
const bringInSight = (tile: HTMLElement | null) => {
  const { top, bottom } = tile?.getBoundingClientRect() ?? { top: 0, bottom: 1 };
  if (bottom <= 0 || top >= window.innerHeight) tile?.scrollIntoView({ block: "center", behavior: "instant" });
};
const tileImage = (index: number) => tileFor(index)?.querySelector("img") ?? null;
/** Every photograph is 3:2, the shape the camera takes, so wider ones lose their ends. A vertical one keeps its own shape. */
const shapeOf = (image: HTMLImageElement) => image.naturalWidth > image.naturalHeight ? 1.5 : image.naturalWidth / image.naturalHeight;
/** As large as fits. The copy already on the page has the same shape, so nothing resizes when the sharp one arrives. */
const fitted = (image: HTMLImageElement | null, touch: boolean) => image?.naturalWidth
  ? { width: `min(${touch ? "100%" : "90vw"}, ${(touch ? 100 : 85) * shapeOf(image)}dvh)`, aspectRatio: `${shapeOf(image)}` } : undefined;

/** The photograph on show stays until the next one is ready. The one that was clicked starts as the copy already on the page. */
function DecodedPhoto({ src, index, reduced }: { src: string; index: number; reduced: boolean }) {
  const [displayed, setDisplayed] = useState<{ src: string; shown: string; sharp?: string; style?: CSSProperties } | null>(() => {
    const here = tileImage(index);
    return here?.complete && here.naturalWidth ? { src, shown: here.currentSrc || here.src, style: fitted(here, false) } : null;
  });
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let active = true;
    const image = new Image();
    setFailed(false);
    image.decoding = 'async';
    image.onload = async () => {
      try { await image.decode(); } catch { /* Loaded images can still be usable after decode rejects. */ }
      if (!active) return;
      const full = image.src;
      setDisplayed(now => now?.src !== src ? { src, shown: full, style: fitted(image, false) } : now.shown === full ? now : { ...now, sharp: full });
    };
    const sized = sizedPhoto(src, "full");
    // If a copy can't be made, the stored photo is tried before giving up.
    image.onerror = () => { if (!active) return; if (image.src === src || sized === src) setFailed(true); else image.src = src; };
    image.src = sized;
    return () => { active = false; image.onload = null; image.onerror = null; };
  }, [src]);
  return <><div className="photo-preview-stage" aria-busy={!failed && displayed?.src !== src}>
    <AnimatePresence initial={false}>
      {displayed && <motion.div key={displayed.src} style={displayed.style} data-motion-image="true" data-shown={displayed.src === src || undefined}
        className="photo-preview-frame" initial={{ opacity: reduced ? 1 : 0 }}
        animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        transition={{ duration: reduced ? 0 : MOTION_DURATION.fast, ease: EASE }}>
        <img src={displayed.shown} alt="" className="photo-preview-image" />
        {displayed.sharp && <img src={displayed.sharp} alt="" className="photo-preview-image photo-preview-sharp" />}
      </motion.div>}
    </AnimatePresence>
  </div>
    <p role="status" aria-atomic="true" className={failed ? 'photo-preview-error' : 'sr-only'}>
      {failed ? 'This photograph could not load. Try another photograph.' : displayed ? '' : 'Loading photograph…'}
    </p>
  </>;
}

/** How far down a photograph is pulled before letting go puts it away. */
const PULL = 90;

/** Photographs side by side, moved by the phone's own scrolling, so a swipe feels like every other swipe. */
function PhotoTrack({ images, index, onNavigate, onClose }: { images: string[]; index: number; onNavigate: (index: number) => void; onClose: () => void }) {
  const track = useRef<HTMLDivElement>(null);
  const shown = useRef(index);
  /** The photograph that was touched starts as the copy already on the page. */
  const [first] = useState(() => { const here = tileImage(index); return here?.complete && here.naturalWidth ? { index, style: { ...fitted(here, true), background: `center / cover url("${here.currentSrc || here.src}")` } } : null; });
  /** Where a button press is heading. Photographs passed on the way don't count. */
  const heading = useRef<number | null>(null);
  const pull = useRef<{ id: number; x: number; y: number; by: number; pulling: boolean } | null>(null);
  const pulled = useRef(false);

  useLayoutEffect(() => {
    const element = track.current;
    if (!element) return;
    // Turning the phone changes every width, so the same photograph is brought back.
    const place = () => element.scrollTo({ left: shown.current * element.clientWidth, behavior: "instant" });
    place();
    const observer = new ResizeObserver(place);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const element = track.current;
    if (!element || shown.current === index) return;
    shown.current = heading.current = index;
    element.scrollTo({ left: index * element.clientWidth, behavior: "smooth" });
  }, [index]);

  const follow = () => {
    const element = track.current!;
    const at = Math.max(0, Math.min(images.length - 1, Math.round(element.scrollLeft / element.clientWidth)));
    if (heading.current !== null) { if (at === heading.current) heading.current = null; return; }
    if (at !== shown.current) { shown.current = at; onNavigate(at); }
  };
  const draw = (by: number, moving: boolean) => {
    const element = track.current!;
    const behind = element.parentElement?.querySelector<HTMLElement>("[data-photo-backdrop]");
    const transition = moving ? "none" : "transform 260ms cubic-bezier(.2, .8, .3, 1), opacity 260ms linear";
    element.style.transition = transition;
    element.style.transform = by ? `translate3d(0, ${by}px, 0) scale(${1 - Math.min(.12, by / 2400)})` : "";
    if (behind) { behind.style.transition = transition; behind.style.opacity = String(1 - Math.min(.6, by / 500)); }
  };
  const release = (event: ReactPointerEvent) => {
    const current = pull.current;
    if (!current || current.id !== event.pointerId) return;
    pull.current = null;
    if (!current.pulling) return;
    if (event.type === "pointerup" && current.by > PULL) onClose(); else draw(0, false);
  };

  return <div ref={track} className="photo-track" onScroll={follow}
    onPointerDown={event => { heading.current = null; pulled.current = false; if (event.isPrimary) pull.current = { id: event.pointerId, x: event.clientX, y: event.clientY, by: 0, pulling: false }; else { pull.current = null; draw(0, false); } }}
    onPointerMove={event => {
      const current = pull.current;
      if (!current || current.id !== event.pointerId) return;
      const by = event.clientY - current.y;
      if (!current.pulling) {
        if (Math.abs(by) < 8 || Math.abs(event.clientX - current.x) > Math.abs(by)) return;
        current.pulling = pulled.current = true;
      }
      current.by = Math.max(0, by);
      draw(current.by, true);
    }}
    onPointerUp={release} onPointerCancel={release}
    onClick={event => { if (!pulled.current && !(event.target instanceof HTMLImageElement)) onClose(); }}>
    {images.map((src, place) => <div key={src} className="loading-frame">
      {Math.abs(place - index) < 3 && <img src={sizedPhoto(src, "full")} alt="" decoding="async" draggable={false} fetchpriority={place === index ? "high" : "low"}
        data-shown={place === index || undefined} data-loaded={first?.index === place ? "" : undefined} style={first?.index === place ? first.style : undefined}
        onLoad={event => { const image = event.currentTarget; Object.assign(image.style, fitted(image, true)); image.dataset.loaded = ""; }} onError={event => showStoredPhoto(event.currentTarget, src)} />}
    </div>)}
  </div>;
}

/** Moves the photograph between the album and full view, and dims everything else on the same clock. It goes last, when everything beside it is on the page. */
function Flight({ src, index }: { src: string; index: number }) {
  const [present, remove] = usePresence();
  const flight = useRef<ReturnType<typeof createFlight> | null>(null);
  const place = useRef(index);
  place.current = index;

  // The empty place in the album is always the one of the photograph on show. It is brought in sight while it is covered.
  const first = useRef(true);
  useLayoutEffect(() => {
    if (first.current) { first.current = false; return; }
    const tile = tileFor(index);
    bringInSight(tile);
    flight.current?.show(tile);
  }, [index]);

  useLayoutEffect(() => {
    const surface = document.querySelector<HTMLElement>("[data-photo-surface]");
    if (!surface) { remove?.(); return; }
    const tile = tileFor(place.current);
    if (!present) bringInSight(tile);
    flight.current ??= createFlight();
    flight.current.go(present ? 1 : 0, {
      photo: surface.querySelector<HTMLElement>("[data-shown]"), tile, still: motionReduced(),
      dims: [...surface.querySelectorAll<HTMLElement>("[data-photo-backdrop], [data-photo-controls]")],
      ready: present ? Promise.race([preloadImage(sizedPhoto(src, "full"), { decode: true, fetchPriority: "high" }), new Promise(resolve => window.setTimeout(resolve, 150))]) : undefined,
    }, () => { if (!present) remove?.(); });
    // Only opening and closing start it. Moving on to another photograph doesn't.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [present]);
  useLayoutEffect(() => () => { flight.current?.end(); flight.current = null; }, []);
  return null;
}

const PhotoPreview = ({ images, currentIndex, onClose, onNavigate }: PhotoPreviewProps) => {
  const reduceMotion=useReducedMotion();
  const last = useRef(0);
  if (currentIndex !== null) last.current = currentIndex;
  const [touch] = useState(() => typeof window.matchMedia === "function" && Boolean(window.matchMedia("(hover: none) and (pointer: coarse)")?.matches));
  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    if (currentIndex === null) return;
    if (e.key === "ArrowRight" && currentIndex < images.length - 1) onNavigate(currentIndex + 1);
    if (e.key === "ArrowLeft" && currentIndex > 0) onNavigate(currentIndex - 1);
  }, [currentIndex, images.length, onNavigate]);

  useEffect(() => {
    if (currentIndex === null) return;
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [currentIndex, handleKeyDown]);

  useEffect(() => {
    if (currentIndex === null || touch) return;

    [images[currentIndex - 1], images[currentIndex + 1]]
      .filter((src): src is string => Boolean(src))
      .forEach((src) => {
        void preloadImage(sizedPhoto(src, "full"), { decode: false, fetchPriority: "low" });
      });
  }, [currentIndex, images, touch]);

  const progress = currentIndex !== null ? (currentIndex + 1) / images.length : 0;

  return (
    <Dialog.Root open={currentIndex!==null} onOpenChange={open=>{if(!open)onClose();}}>
    <AnimatePresence>
      {currentIndex !== null && (
        <Dialog.Portal forceMount><Dialog.Content forceMount asChild aria-describedby={undefined}
          onCloseAutoFocus={event=>{event.preventDefault();tileFor(last.current)?.focus({preventScroll:true});}}>
        <MotionSurface data-photo-surface
          className="fixed inset-0 z-[100] flex items-center justify-center"
        >
          <Dialog.Title className="sr-only">Photograph {currentIndex+1} of {images.length}</Dialog.Title>
          <div data-photo-backdrop className="absolute inset-0" onClick={onClose} style={{ background: touch ? "black" : "rgb(0 0 0 / .94)" }} />

          {touch ? <PhotoTrack images={images} index={currentIndex} onNavigate={onNavigate} onClose={onClose} />
            : <DecodedPhoto src={images[currentIndex]} index={currentIndex} reduced={reduceMotion} />}

          <div data-photo-controls className="absolute inset-0 z-10 pointer-events-none [&>*]:pointer-events-auto">
          <CornerClose aria-label="Close photograph" onClick={onClose} className="absolute" />

          {/* Progress bar */}
          <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-10 w-24 h-[2px] bg-white/10 overflow-hidden rounded-full">
            <motion.div
              className="h-full bg-white/40"
              animate={{ width: `${progress * 100}%` }}
              transition={{ duration: reduceMotion?0:MOTION_DURATION.fast, ease: EASE }}
            />
          </div>

          <AnimatePresence initial={false}>
            {currentIndex > 0 && (
              <motion.button
                key="prev"
                aria-label="Previous photograph"
                className="photo-preview-nav photo-preview-nav--previous"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: reduceMotion?0:0.2 }}
                onClick={() => onNavigate(currentIndex - 1)}
              >
                <ChevronLeft className="w-5 h-5" strokeWidth={1.5} />
              </motion.button>
            )}
          </AnimatePresence>

          <AnimatePresence initial={false}>
            {currentIndex < images.length - 1 && (
              <motion.button
                key="next"
                aria-label="Next photograph"
                className="photo-preview-nav photo-preview-nav--next"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: reduceMotion?0:0.2 }}
                onClick={() => onNavigate(currentIndex + 1)}
              >
                <ChevronRight className="w-5 h-5" strokeWidth={1.5} />
              </motion.button>
            )}
          </AnimatePresence>
          </div>
          <Flight src={images[currentIndex]} index={currentIndex} />
        </MotionSurface>
        </Dialog.Content></Dialog.Portal>
      )}
    </AnimatePresence>
    </Dialog.Root>
  );
};

export default PhotoPreview;
