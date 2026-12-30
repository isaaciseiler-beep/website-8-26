import MotionSurface from "@/components/MotionSurface";
import { useMotionPreference as useReducedMotion } from "@/hooks/useMotionPreference";
import { type PointerEvent as ReactPointerEvent, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import * as Dialog from "@radix-ui/react-dialog";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { preloadImage } from "@/lib/imagePreload";
import { showStoredPhoto, sizedPhoto } from "@/lib/photoSize";
import { MOTION_DURATION, MOTION_EASE_ENTER } from "@/lib/motion";

const EASE = MOTION_EASE_ENTER;

interface PhotoPreviewProps {
  images: string[];
  currentIndex: number | null;
  onClose: () => void;
  onNavigate: (index: number) => void;
}

/** The outgoing photograph stays visible until the latest requested image decodes. */
function DecodedPhoto({ src, reduced }: { src: string; reduced: boolean }) {
  const [displayed, setDisplayed] = useState<{ src: string; shown: string } | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let active = true;
    const image = new Image();
    setFailed(false);
    image.decoding = 'async';
    image.onload = async () => {
      try { await image.decode(); } catch { /* Loaded images can still be usable after decode rejects. */ }
      if (active) setDisplayed({ src, shown: image.src });
    };
    const sized = sizedPhoto(src, "full");
    // If a copy can't be made, the stored photo is tried before giving up.
    image.onerror = () => { if (!active) return; if (image.src === src || sized === src) setFailed(true); else image.src = src; };
    image.src = sized;
    return () => { active = false; image.onload = null; image.onerror = null; };
  }, [src]);
  return <><div className="photo-preview-stage" aria-busy={!failed && displayed?.src !== src}>
    <AnimatePresence initial={false}>
      {displayed && <motion.img key={displayed.src} src={displayed.shown} alt="" data-motion-image="true"
        className="site-corner photo-preview-image" initial={{ opacity: reduced ? 1 : 0 }}
        animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        transition={{ duration: reduced ? 0 : MOTION_DURATION.fast, ease: EASE }} />}
    </AnimatePresence>
  </div>
    <p role="status" aria-atomic="true" className={failed ? 'photo-preview-error' : displayed ? 'sr-only' : 'photo-preview-loading'}>
      {failed ? 'This photograph could not load. Try another photograph.' : !displayed ? 'Loading photograph…' : ''}
    </p>
  </>;
}

/** How far down a photograph is pulled before letting go puts it away. */
const PULL = 90;

/** Photographs side by side, moved by the phone's own scrolling, so a swipe feels like every other swipe. */
function PhotoTrack({ images, index, onNavigate, onClose }: { images: string[]; index: number; onNavigate: (index: number) => void; onClose: () => void }) {
  const track = useRef<HTMLDivElement>(null);
  const shown = useRef(index);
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
    {images.map((src, place) => <div key={src}>
      {Math.abs(place - index) < 3 && <img src={sizedPhoto(src, "full")} alt="" decoding="async" draggable={false} fetchpriority={place === index ? "high" : "low"}
        onLoad={event => { event.currentTarget.dataset.loaded = ""; }} onError={event => showStoredPhoto(event.currentTarget, src)} />}
    </div>)}
  </div>;
}

const PhotoPreview = ({ images, currentIndex, onClose, onNavigate }: PhotoPreviewProps) => {
  const opener=useRef<HTMLElement|null>(null);
  const reduceMotion=useReducedMotion();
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
          onOpenAutoFocus={()=>{opener.current=document.activeElement as HTMLElement;}}
          onCloseAutoFocus={event=>{event.preventDefault();opener.current?.focus({preventScroll:true});}}>
        <MotionSurface
          className="fixed inset-0 z-[100] flex items-center justify-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reduceMotion?0:MOTION_DURATION.fast, ease: EASE }}
        >
          <Dialog.Title className="sr-only">Photograph {currentIndex+1} of {images.length}</Dialog.Title>
          {/* Blurring a whole page is slow on a phone, and black says the same. */}
          <div data-photo-backdrop className="absolute inset-0" onClick={onClose} style={touch ? { background: "black" } : { background: "rgba(0,0,0,0.88)", backdropFilter: "blur(40px)", WebkitBackdropFilter: "blur(40px)" }} />

          <button aria-label="Close photograph" onClick={onClose} className="photo-preview-close">
            <X className="w-4 h-4" />
          </button>

          {/* Progress bar */}
          <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-10 w-24 h-[2px] bg-white/10 overflow-hidden rounded-full">
            <motion.div
              className="h-full bg-white/40"
              animate={{ width: `${progress * 100}%` }}
              transition={{ duration: reduceMotion?0:MOTION_DURATION.fast, ease: EASE }}
            />
          </div>

          {touch ? <PhotoTrack images={images} index={currentIndex} onNavigate={onNavigate} onClose={onClose} />
            : <DecodedPhoto src={images[currentIndex]} reduced={reduceMotion} />}

          <AnimatePresence>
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

          <AnimatePresence>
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
        </MotionSurface>
        </Dialog.Content></Dialog.Portal>
      )}
    </AnimatePresence>
    </Dialog.Root>
  );
};

export default PhotoPreview;
