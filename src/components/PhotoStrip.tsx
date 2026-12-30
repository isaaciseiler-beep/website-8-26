import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { ChevronRight } from "lucide-react";
import { Link } from "react-router-dom";
import { useMotionPreference as useReducedMotion, usePageVisible } from "@/hooks/useMotionPreference";
import { useIsMobile } from "@/hooks/use-mobile";
import { featuredPhotos } from "@/lib/photoAlbums";
import { isLowDataConnection, preloadImage, scheduleImagePreloads } from "@/lib/imagePreload";
import { closedAim, layoutStrip, nearestSlot, openAim, spring, type StripSizes } from "@/lib/photoStripMotion";
import "./photo-strip.css";

const STEP = 46;
const CARD_W = 300; // a slim slice shows the leading edge of this center crop
const CARD_H = 420;
const PREVIEW_W = CARD_H * 1.5;
const DRIFT = 16; // px per second along the strip
const FLING = 2400;
const OVERLAP = 2; // each photo runs under the next, so an edge never exposes the background
const stripHover = {
  intent: 135,
  approach: 320,
  slop: 12,
  release: 180,
  handoff: 380,
};

const set = featuredPhotos;
const SET_WIDTH = set.length * STEP;
const albumHref = (folder: string) => `/photos?album=${encodeURIComponent(folder)}`;
const reveal = (img: HTMLImageElement | null) => { if (img?.complete && img.naturalWidth) img.classList.add("is-loaded"); };

type Opening = { value: number; velocity: number };
type Drag = { start: number; last: number; time: number; velocity: number; moving: boolean };

export default function PhotoStrip() {
  const reduced = useReducedMotion();
  const visible = usePageVisible();
  const isMobile = useIsMobile();
  const scale = isMobile ? 0.72 : 1;
  const stripFrame = useRef<HTMLDivElement>(null);
  const captionAction = useRef<HTMLAnchorElement>(null);
  const slides = useRef<(HTMLAnchorElement | null)[]>([]);
  const photos = useRef<(HTMLSpanElement | null)[]>([]);

  // All motion lives here and is drawn together, once per frame.
  const position = useRef({ value: SET_WIDTH * 0.35, velocity: 0 });
  const aim = useRef<number | null>(null); // where the strip is settling, or null while it drifts
  const openings = useRef(new Map<number, Opening>());
  const speed = useRef(DRIFT);

  const held = useRef(false);
  const intent = useRef(0);
  const leaving = useRef(0);
  const frame = useRef(0);
  const pointer = useRef<{ x: number; y: number } | null>(null);
  const hoverOrigin = useRef<number | null>(null);
  const handoffUntil = useRef(0);
  const hovered = useRef<number | null>(null);
  const drag = useRef<Drag | null>(null);
  const dragged = useRef(false);
  const activeRef = useRef<number | null>(null);
  const focusedRef = useRef<number | null>(null);
  const [width, setWidth] = useState(1200);
  const [near, setNear] = useState(false);
  const [onScreen, setOnScreen] = useState(true);
  const [active, setActive] = useState<number | null>(null);
  const [captioned, setCaptioned] = useState<number | null>(null);
  const [opened, setOpened] = useState<ReadonlySet<number>>(() => new Set());
  const [focused, setFocused] = useState<number | null>(null);
  const [loaded, setLoaded] = useState<ReadonlySet<string>>(() => new Set());
  focusedRef.current = focused;

  const photoWidth = Math.max(CARD_W, Math.round(Math.min(PREVIEW_W, (width - 16) / scale)));
  const crop = (photoWidth - CARD_W) / 2;
  const sizes = useRef<StripSizes>({ step: STEP, open: photoWidth, count: set.length });

  const draw = () => {
    const { open } = sizes.current;
    const inset = (open - CARD_W) / 2;
    layoutStrip(position.current.value, sizes.current, index => openings.current.get(index)?.value ?? 0).forEach(({ index, order, x, openness }) => {
      const slide = slides.current[index];
      const photo = photos.current[index];
      if (!slide || !photo) return;
      slide.style.transform = `translate3d(${x}px, 0, 0)`;
      slide.style.zIndex = String(order);
      slide.style.width = `${(openness || activeRef.current === index ? open : STEP) + OVERLAP}px`;
      photo.style.transform = `translate3d(${-inset * (1 - openness)}px, 0, 0)`;
    });
  };

  // With reduced motion, everything lands in its final place at once.
  const settle = () => {
    const index = activeRef.current;
    openings.current.clear();
    if (index !== null) openings.current.set(index, { value: 1, velocity: 0 });
    if (aim.current !== null) position.current = { value: aim.current, velocity: 0 };
    speed.current = 0;
    if (index === null) aim.current = null;
    setOpened(new Set(index === null ? [] : [index]));
    draw();
  };

  // Keep an open photo centered when its width changes.
  useLayoutEffect(() => {
    const change = (photoWidth - sizes.current.open) / 2;
    sizes.current = { step: STEP, open: photoWidth, count: set.length };
    if (activeRef.current !== null && aim.current !== null) {
      aim.current += change;
      position.current.value += change;
    }
    draw();
  }, [photoWidth]);

  useLayoutEffect(() => {
    const node = stripFrame.current;
    if (!node) return;
    const measure = () => setWidth(node.getBoundingClientRect().width);
    measure();
    const resize = new ResizeObserver(measure);
    resize.observe(node);
    // Photos start loading a screen before the strip arrives, and drift pauses while it is out of view.
    if (typeof IntersectionObserver === "undefined") { setNear(true); return () => resize.disconnect(); }
    const approach = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) setNear(true); }, { rootMargin: "100% 0px" });
    const view = new IntersectionObserver(([entry]) => setOnScreen(entry.isIntersecting));
    approach.observe(node);
    view.observe(node);
    return () => { resize.disconnect(); approach.disconnect(); view.disconnect(); };
  }, []);

  // The small full photos are what a slice opens into before its large version arrives.
  useEffect(() => near ? scheduleImagePreloads(set.map(photo => photo.small), { fetchPriority: "low" }) : undefined, [near]);

  useEffect(() => {
    if (reduced) { settle(); return; }
    if (!visible || !onScreen) return;
    let id = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;
      const index = activeRef.current;
      if (!drag.current?.moving) {
        // Hover eases the drift to a stop. Leaving, or a swipe, eases back into it.
        const target = held.current || index !== null ? 0 : DRIFT;
        speed.current += (target - speed.current) * (1 - Math.exp(-dt / (target ? 0.6 : 0.09)));
        if (Math.abs(speed.current - target) < 0.2) speed.current = target;
        const travel = speed.current * dt;
        position.current.value += travel;
        if (aim.current !== null) aim.current += travel;
      }
      // One spring moves the strip and every opening, so any mix of interruptions stays in step.
      let settled = true;
      openings.current.forEach((opening, key) => {
        const next = spring(opening.value, opening.velocity, key === index ? 1 : 0, dt);
        openings.current.set(key, next);
        if (key === index) return;
        if (Math.abs(next.value) > 0.0004 || Math.abs(next.velocity) > 0.004) settled = false;
      });
      if (aim.current !== null) {
        position.current = spring(position.current.value, position.current.velocity, aim.current, dt);
        if (Math.abs(position.current.value - aim.current) > 0.2 || Math.abs(position.current.velocity) > 2) settled = false;
      }
      if (index === null && settled) {
        if (openings.current.size) {
          openings.current.clear();
          setOpened(new Set());
        }
        aim.current = null;
        position.current = { value: ((position.current.value % SET_WIDTH) + SET_WIDTH) % SET_WIDTH, velocity: 0 };
      }
      draw();
      id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduced, visible, onScreen]);

  useEffect(() => () => {
    window.clearTimeout(intent.current);
    window.clearTimeout(leaving.current);
    cancelAnimationFrame(frame.current);
  }, []);

  // Scrolling moves the ribbon under a resting pointer without any pointer event, so hit-test again.
  useEffect(() => {
    const rescan = () => { if (pointer.current && !frame.current) frame.current = requestAnimationFrame(follow); };
    window.addEventListener("scroll", rescan, { passive: true });
    return () => window.removeEventListener("scroll", rescan);
  });

  // A tap elsewhere on the page settles a photo that was lifted by touch.
  useEffect(() => {
    if (active === null) return;
    const dismiss = (event: PointerEvent) => {
      if (event.pointerType === "touch" && !stripFrame.current?.contains(event.target as Node)) release();
    };
    document.addEventListener("pointerdown", dismiss);
    return () => document.removeEventListener("pointerdown", dismiss);
  });

  const engage = () => {
    window.clearTimeout(leaving.current);
    leaving.current = 0;
    held.current = true;
    // A hover eases out the ambient drift. A tap can also interrupt a fast fling.
    speed.current = Math.max(-DRIFT, Math.min(DRIFT, speed.current));
  };

  const prepare = (index: number) => {
    void preloadImage(set[index].small);
    if (!isLowDataConnection()) void preloadImage(set[index].large, { decode: true });
  };

  const close = () => {
    const index = activeRef.current;
    if (index === null) return;
    activeRef.current = null;
    setActive(null);
    // Fold back around the photo's own center, then drift on from there.
    aim.current = closedAim(nearestSlot(index, position.current.value, sizes.current), sizes.current);
    if (reduced) settle();
  };

  const lift = (index: number, fromPointer = false) => {
    window.clearTimeout(intent.current);
    engage();
    if (activeRef.current === index) return;
    prepare(index);
    hoverOrigin.current = fromPointer ? pointer.current?.x ?? null : null;
    handoffUntil.current = performance.now() + stripHover.handoff;
    aim.current = openAim(nearestSlot(index, position.current.value, sizes.current), sizes.current);
    if (!openings.current.has(index)) openings.current.set(index, { value: 0, velocity: 0 });
    activeRef.current = index;
    setActive(index);
    setCaptioned(index);
    setOpened(current => new Set(current).add(index));
    if (reduced) settle();
  };

  const slotAt = (x: number, y: number) => {
    const slot = document.elementFromPoint(x, y)?.closest<HTMLElement>("[data-slot]");
    return slot && stripFrame.current?.contains(slot) ? Number(slot.dataset.slot) : null;
  };

  const requestLift = (index: number, delay: number) => {
    engage();
    prepare(index);
    window.clearTimeout(intent.current);
    const attempt = () => {
      const remaining = handoffUntil.current - performance.now();
      if (!reduced && remaining > 0) {
        intent.current = window.setTimeout(attempt, remaining);
        return;
      }
      const point = pointer.current;
      if (point && slotAt(point.x, point.y) === index) lift(index, true);
      else {
        hovered.current = null;
        if (!frame.current) frame.current = requestAnimationFrame(follow);
      }
    };
    intent.current = window.setTimeout(attempt, delay);
  };

  const release = (delay = stripHover.release) => {
    window.clearTimeout(intent.current);
    if (leaving.current) return;
    leaving.current = window.setTimeout(() => {
      leaving.current = 0;
      held.current = false;
      hoverOrigin.current = null;
      close();
    }, delay);
  };

  // The open photo keeps the pointer. Other slices remain reachable as they slide away.
  const follow = () => {
    frame.current = 0;
    const bounds = stripFrame.current?.getBoundingClientRect();
    if (!pointer.current || !bounds) return;
    const { x, y } = pointer.current;
    const center = bounds.left + bounds.width / 2;
    const index = slotAt(x, y);
    if (index !== null && index !== activeRef.current) {
      const origin = hoverOrigin.current;
      if (origin !== null && Math.abs(x - origin) < stripHover.slop) {
        hovered.current = null;
        window.clearTimeout(intent.current);
        engage();
        return;
      }
      if (index !== hovered.current) {
        hovered.current = index;
        // Let the pointer travel to the center without immediately opening the slices it crosses.
        const approaching = origin !== null && (x - origin) * (x - center) <= 0;
        requestLift(index, approaching ? stripHover.approach : stripHover.intent);
      }
      return;
    }
    hovered.current = null;
    window.clearTimeout(intent.current);
    if (index !== null) {
      engage();
      // Clear the approach once the pointer has reached the preview's final area.
      if (Math.abs(x - center) < photoWidth * scale / 2) hoverOrigin.current = null;
    } else if (activeRef.current !== null && document.elementFromPoint(x, y)?.closest(".photo-strip-caption")) {
      engage();
    } else if ((activeRef.current !== null || held.current) && !hasPreviewFocus()) release();
  };

  const hasPreviewFocus = () => focusedRef.current !== null || captionAction.current === document.activeElement;

  const focusSlide = (index: number) => {
    // A click focuses the slide too, but only the keyboard should pin it open.
    if (!slides.current[index]?.matches(":focus-visible")) return;
    setFocused(index);
    lift(index);
    stripFrame.current?.scrollIntoView?.({ block: "nearest", behavior: reduced ? "auto" : "smooth" });
  };

  const startDrag = (x: number, time: number) => { drag.current = { start: x, last: x, time, velocity: 0, moving: false }; };

  const moveDrag = (x: number, time: number) => {
    const current = drag.current;
    if (!current) return;
    if (!current.moving) {
      if (Math.abs(x - current.start) < 8) return;
      // A sideways swipe scrubs the ribbon and closes the preview.
      current.moving = true;
      dragged.current = true;
      window.clearTimeout(leaving.current);
      leaving.current = 0;
      held.current = false;
      hoverOrigin.current = null;
      close();
    }
    const delta = (current.last - x) / scale;
    const dt = Math.max(1, time - current.time) / 1000;
    current.velocity = current.velocity * 0.2 + (delta / dt) * 0.8;
    current.last = x;
    current.time = time;
    position.current.value += delta;
    if (aim.current !== null) aim.current += delta;
    draw();
  };

  const endDrag = (fling: boolean) => {
    const current = drag.current;
    drag.current = null;
    if (current?.moving && fling) speed.current = Math.max(-FLING, Math.min(FLING, current.velocity));
    if (current && !current.moving && activeRef.current === null) release();
  };

  const caption = captioned === null ? null : set[captioned];

  return (
    <section className={`photo-strip photos-shell${reduced ? " is-reduced" : ""}${active !== null ? " is-open" : ""}`} aria-label="Selected photographs"
      style={{
        "--strip-card-width": `${CARD_W}px`,
        "--strip-card-height": `${CARD_H}px`,
        "--strip-photo-width": `${photoWidth}px`,
        "--strip-overlap": `${OVERLAP}px`,
        "--strip-crop": `${crop}px`,
        "--strip-scale": scale,
      } as CSSProperties}>
      <div ref={stripFrame} className="photo-strip-frame"
        onPointerMove={event => {
          if (event.pointerType === "touch") { moveDrag(event.clientX, event.timeStamp); return; }
          pointer.current = { x: event.clientX, y: event.clientY };
          if (!frame.current) frame.current = requestAnimationFrame(follow);
        }}
        onPointerDown={event => {
          if (event.pointerType !== "touch") return;
          pointer.current = null;
          hoverOrigin.current = null;
          startDrag(event.clientX, event.timeStamp);
          dragged.current = false;
          if ((event.target as Element).closest("[data-slot], .photo-strip-caption")) engage();
          else release(0);
        }}
        onPointerUp={event => { if (event.pointerType === "touch") endDrag(true); }}
        onPointerCancel={() => endDrag(false)}
        onClickCapture={event => {
          if (!dragged.current || event.detail === 0) return;
          // The end of a swipe is not a tap.
          dragged.current = false;
          event.preventDefault();
          event.stopPropagation();
        }}
        onPointerLeave={event => {
          if (event.pointerType === "touch") return;
          hovered.current = null;
          pointer.current = null;
          // Keyboard focus keeps its photo lifted even when the pointer drifts away.
          if (!hasPreviewFocus()) release();
        }}
        onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) { setFocused(null); release(0); } }}>
        <div className="photo-strip-viewport">
          <div className="photo-strip-plane">
            {set.map((photo, index) => {
              const isOpened = opened.has(index);
              return (
                <Link key={photo.slice} ref={node => { slides.current[index] = node; }} to={albumHref(photo.folder)} data-slot={index} draggable={false}
                  className={`photo-strip-slide${isOpened ? " is-opened" : ""}${focused === index ? " is-focused" : ""}`}
                  aria-label={`Open ${photo.location} album`}
                  onFocus={() => focusSlide(index)}
                  onClick={event => {
                    // A slice previews the photo. The expanded photo opens its album.
                    if (event.detail === 0 || event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
                    if (activeRef.current === index && (openings.current.get(index)?.value ?? 0) > 0.6) return;
                    event.preventDefault();
                    lift(index, true);
                  }}>
                  <span ref={node => { photos.current[index] = node; }} className="photo-strip-photo">
                    {isOpened && <img src={photo.small} alt="" decoding="sync" draggable={false} data-motion-image="true" className="photo-strip-full" />}
                    {near && <img ref={reveal} src={photo.slice} alt="" decoding="async" draggable={false} data-motion-image="true" className="photo-strip-slice" onLoad={event => event.currentTarget.classList.add("is-loaded")} />}
                    {isOpened && <img src={photo.large} alt="" decoding="async" draggable={false} data-motion-image="true" className={`photo-strip-full photo-strip-large${loaded.has(photo.large) ? " is-loaded" : ""}`}
                      onLoad={() => setLoaded(current => current.has(photo.large) ? current : new Set(current).add(photo.large))} />}
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
        <div className={`photo-strip-caption${active !== null ? " is-shown" : ""}`}>
          {caption && <div className="strip-caption-content" key={caption.folder}>
            <span>{caption.location}</span>
            <Link ref={captionAction} className="photo-strip-action" to={albumHref(caption.folder)} aria-label={`View ${caption.location} album`}>
              View album <ChevronRight size={16} strokeWidth={1.65} aria-hidden="true" />
            </Link>
          </div>}
        </div>
      </div>
    </section>
  );
}
