import { type KeyboardEvent, type MouseEvent, type PointerEvent, useCallback, useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";
import { useMotionPreference } from "@/hooks/useMotionPreference";
import { crateDistance, crateRecord, crateRest, createWheelReader, GAP, type Glide, glideAt, sleevePose, startGlide } from "@/lib/crateMotion";
import { musicAlbums, type MusicAlbum } from "@/lib/musicAlbums";
import { createRecordSound, type SoundState } from "@/lib/recordSound";
import "./crate.css";

const COUNT = musicAlbums.length;
/** Records looked up at once, so TIDAL is never flooded. */
const LOOKUPS = 3;
const artwork = (image: string) => image.startsWith("https://i.scdn.co/") ? image : `/music-artwork/${image.split("/").pop()}`;
/** TIDAL's album page once it is known, and a search for the album until then. */
const tidalLink = ({ album, artist }: MusicAlbum) => `https://tidal.com/search?q=${encodeURIComponent(`${artist.split(",")[0]} ${album}`)}`;

/** TIDAL's full logo, drawn from its own artwork. Its guidelines ask for this version, in white on black, beside anything of theirs. */
const TidalLogo = () => (
  <svg viewBox="0 0 758 100" aria-hidden="true" fill="currentColor">
    <path transform="translate(0 -1.94) scale(4.722)" d="M21.1775 5.70464L15.8834 10.9992L10.589 5.70464L15.8834 .411743ZM21.1775 16.2936L15.8834 21.5882L10.589 16.2936L15.8834 10.9993ZM10.5886 5.70506L5.29417 10.9997L0 5.70506L5.29417 .411743ZM31.7655 5.70506L26.4715 10.9997L21.1769 5.70506L26.4715 .411743Z" />
    <path fillRule="evenodd" transform="translate(-151.8 -66.5) scale(2.72)" d="M156.789 60.3781H149.624V35.3993H140.367V29.3612H166.045V35.3993H156.789V60.3781ZM194.671 60.3781H187.475V29.3612H194.68V60.3781ZM321.767 54.2605H334.222V60.3781H314.562V29.3612H321.767V54.2605ZM218.644 29.3612H230.308C238.918 29.3612 247.48 33.8421 247.48 44.7822C247.48 55.0947 239.088 60.3701 230.736 60.3701H218.644V29.3612ZM225.639 54.3002H230.106C236.115 54.3002 240.122 50.6138 240.122 44.7425C240.122 39.1652 236.075 35.3993 230.275 35.3993H225.639V54.3002ZM287.455 60.3781H295.37L282.382 29.3612H274.951L261.833 60.3781H269.539L271.865 54.2605H285.161L287.455 60.3781ZM273.788 48.7467L278.537 36.6149L283.246 48.7467H273.788Z" />
  </svg>
);

/** A thin ring around the button that fills as the preview plays. */
function Progress({ playing, record, read }: { playing: boolean; record: number; read: () => number }) {
  const ring = useRef<SVGCircleElement>(null);
  const latest = useRef(read);
  latest.current = read;
  useEffect(() => {
    let frame = 0;
    const draw = () => {
      if (ring.current) ring.current.style.strokeDashoffset = String(1 - latest.current());
      if (playing) frame = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(frame);
  }, [playing, record]);
  return <svg className="crate-ring" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="19" /><circle ref={ring} cx="20" cy="20" r="19" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1} /></svg>;
}

/** One name gives way to the next, both on screen for a moment, so there is never a blank. */
function Caption({ album }: { album: MusicAlbum }) {
  const [shown, setShown] = useState<{ now: MusicAlbum; before?: MusicAlbum }>({ now: album });
  if (shown.now !== album) setShown({ now: album, before: shown.now });
  const words = ({ album: title, artist }: MusicAlbum) => <><p>{title}</p><p>{artist}</p></>;
  return (
    <div className="crate-caption">
      {shown.before && <div key={`out ${shown.before.image}`} className="crate-caption-out" aria-hidden="true" onAnimationEnd={() => setShown({ now: album })}>{words(shown.before)}</div>}
      <div key={shown.now.image} data-arriving={shown.before && "" }>{words(shown.now)}</div>
    </div>
  );
}

/** An endless row of album covers, all one size. The one at the left edge is named below, and half of the third shows there is more. It moves only when someone moves it, and plays a preview of the record they land on. */
export default function Crate() {
  const reduced = useMotionPreference();
  const crate = useRef<HTMLDivElement>(null);
  const sleeves = useRef<(HTMLAnchorElement | null)[]>([]);
  /** Where the row is, how fast it goes, and the move it is on, if any. While a hand is on it, there is none: it is simply where the hand puts it. */
  const travel = useRef({ at: 0, speed: 0 });
  const glide = useRef<{ move: Glide; start: number } | null>(null);
  const held = useRef(false);
  const target = useRef(0);
  const wake = useRef(() => {});
  const drag = useRef<{ id: number; from: number; start: number; at: number; time: number; speed: number; moved: boolean } | null>(null);
  const suppressClick = useRef(false);
  const [front, setFront] = useState(0);
  /** The record the caption and the player speak of. It changes once, as the row arrives. */
  const [named, setNamed] = useState(0);
  const touched = useRef(false);
  const sound = useRef<ReturnType<typeof createRecordSound> | null>(null);
  const [preview, setPreview] = useState<SoundState>({ ready: false, record: 0, status: "idle" });

  /** Covers come from TIDAL. The site's own copies show only while TIDAL is off, never beside it. */
  const [source, setSource] = useState<"waiting" | "tidal" | "own">("waiting");
  const [covers, setCovers] = useState<Record<number, string | null>>({});
  const asked = useRef(new Set<number>());

  /** Goes to a cover in one move, from wherever the row is and at the speed it has. */
  const flipTo = useCallback((stop: number) => {
    const to = Math.round(stop);
    held.current = false;
    if (to !== target.current || travel.current.at !== to) touched.current = true;
    target.current = to;
    glide.current = travel.current.at === to ? null : { move: startGlide(travel.current.at, to, travel.current.speed), start: 0 };
    wake.current();
  }, []);
  /** Flips to a record the short way round. */
  const flipToRecord = (index: number) => {
    flipTo(target.current + crateDistance(index, target.current, COUNT));
  };
  /** The row under a hand moves exactly as far as the hand does. */
  const nudge = useCallback((pixels: number) => {
    touched.current = true;
    held.current = true;
    glide.current = null;
    travel.current = { at: travel.current.at + pixels / ((sleeves.current[0]?.offsetWidth || 400) + GAP), speed: 0 };
    wake.current();
  }, []);
  /** Lets go of the row, at a speed in pixels a millisecond. */
  const settle = useCallback((speed: number, from: number) => {
    const pace = speed * 1000 / ((sleeves.current[0]?.offsetWidth || 400) + GAP);
    travel.current.speed = pace;
    flipTo(crateRest(travel.current.at, pace, from));
  }, [flipTo]);
  useEffect(() => {
    const element = crate.current;
    if (!element) return;
    let frame = 0;
    let width = 0;
    const draw = (time: number) => {
      frame = 0;
      const moving = glide.current;
      if (moving) {
        moving.start ||= time - 8;
        const next = glideAt(moving.move, reduced ? Infinity : (time - moving.start) / 1000);
        travel.current = { at: next.at, speed: next.speed };
        if (next.done) glide.current = null;
      }
      const { at } = travel.current;
      const record = crateRecord(at, COUNT);
      setFront(record);
      // On a long throw the caption waits for the cover it ends on, instead of naming every one it passes.
      if (!glide.current || Math.abs(target.current - at) < 0.5) setNamed(record);
      sleeves.current.forEach((sleeve, index) => {
        if (!sleeve) return;
        const distance = crateDistance(index, at, COUNT);
        const pose = sleevePose(distance, width);
        sleeve.style.visibility = pose.visible ? "visible" : "hidden";
        if (!pose.visible) return;
        sleeve.style.transform = `translate3d(${pose.x}px, 0, 0)`;
      });
      if (glide.current) { if (touched.current) sound.current?.leave(record); schedule(); return; }
      if (held.current) { sound.current?.leave(record); return; }
      if (touched.current) { touched.current = false; sound.current?.land(record); }
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(draw); };
    wake.current = schedule;
    const measure = () => { width = sleeves.current[0]?.getBoundingClientRect().width || 400; schedule(); };
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    measure();
    return () => { observer.disconnect(); cancelAnimationFrame(frame); wake.current = () => {}; };
  }, [reduced]);

  // Songs belong to this part of the page: they stop when it scrolls away, or the tab does.
  useEffect(() => {
    const element = crate.current;
    if (!element) return;
    const player = sound.current = createRecordSound(setPreview);
    const hide = () => { if (document.hidden) player.stop(); };
    const observer = new IntersectionObserver(([entry]) => { if (entry.intersectionRatio < 0.25) player.stop(); }, { threshold: [0, 0.25] });
    // Covers get a head start, so they are in place by the time the stack scrolls into view.
    const near = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) void player.prepare().then(ready => { if (sound.current === player) setSource(ready ? "tidal" : "own"); });
    }, { rootMargin: "100% 0px" });
    observer.observe(element);
    near.observe(element);
    document.addEventListener("visibilitychange", hide);
    return () => { observer.disconnect(); near.disconnect(); document.removeEventListener("visibilitychange", hide); player.dispose(); sound.current = null; };
  }, []);

  // Looks up the sleeves in sight, front first, and a couple past them.
  useEffect(() => {
    const player = sound.current;
    if (source !== "tidal" || !player) return;
    let live = true;
    const queue = musicAlbums.map((_, index) => index)
      .filter(index => !asked.current.has(index) && Math.abs(crateDistance(index, front, COUNT)) < 5)
      .sort((a, b) => Math.abs(crateDistance(a, front, COUNT)) - Math.abs(crateDistance(b, front, COUNT)));
    const next = async () => {
      while (live && queue.length) {
        const index = queue.shift()!;
        asked.current.add(index);
        const cover = await player.cover(index).catch(() => { asked.current.delete(index); return null; });
        if (sound.current === player) setCovers(known => ({ ...known, [index]: cover }));
      }
    };
    for (let count = 0; count < LOOKUPS; count++) void next();
    return () => { live = false; };
  }, [source, front]);

  // The keyboard follows the front sleeve.
  useEffect(() => {
    const focused = document.activeElement;
    if (focused?.classList.contains("crate-sleeve") && crate.current?.contains(focused)) sleeves.current[front]?.focus({ preventScroll: true });
  }, [front]);

  useEffect(() => {
    const element = crate.current;
    if (!element) return;
    let release: ReturnType<typeof setTimeout> | undefined;
    let from = 0;
    const reader = createWheelReader();
    const wheel = (event: WheelEvent) => {
      if (event.ctrlKey || event.metaKey) return;
      const scale = event.deltaMode === 1 ? 24 : event.deltaMode === 2 ? 400 : 1;
      const move = reader.read(event.deltaX * scale, event.deltaY * scale, event.timeStamp);
      // Up and down belongs to the page, for the whole swipe. So does sideways to the row, and the page holds still.
      if (move.kind === "page") return;
      event.preventDefault();
      if (move.kind === "hold") return;
      if (move.kind === "begin") from = Math.abs(target.current - travel.current.at) < 1 ? target.current : travel.current.at;
      nudge(move.by);
      clearTimeout(release);
      if (move.kind === "release") settle(move.speed, from);
      else release = setTimeout(() => settle(reader.rest(), from), 90);
    };
    element.addEventListener("wheel", wheel, { passive: false });
    return () => { element.removeEventListener("wheel", wheel); clearTimeout(release); };
  }, [nudge, settle]);

  const startDrag = (event: PointerEvent<HTMLElement>) => {
    suppressClick.current = false;
    if (!event.isPrimary || event.pointerType === "mouse" && event.button !== 0) return;
    const at = event.clientX;
    drag.current = { id: event.pointerId, from: target.current, start: at, at, time: event.timeStamp, speed: 0, moved: false };
  };
  const moveDrag = (event: PointerEvent<HTMLElement>) => {
    const current = drag.current;
    if (!current || current.id !== event.pointerId) return;
    const at = event.clientX;
    if (!current.moved) {
      if (Math.abs(at - current.start) < 6) return;
      current.moved = true;
      suppressClick.current = true;
      // Taking over a touch makes the sleeve under it report a lost capture, which is not the end of the swipe.
      event.currentTarget.setPointerCapture?.(event.pointerId);
    }
    const distance = current.at - at;
    const speed = distance / Math.max(4, Math.min(60, event.timeStamp - current.time));
    current.speed = current.speed ? current.speed * 0.5 + speed * 0.5 : speed;
    current.at = at;
    current.time = event.timeStamp;
    nudge(distance);
  };
  const endDrag = (event: PointerEvent<HTMLElement>) => {
    const current = drag.current;
    if (!current || current.id !== event.pointerId) return;
    drag.current = null;
    // A press that never moved leaves the row alone.
    if (current.moved) settle(event.type === "pointerup" && event.timeStamp - current.time < 80 ? current.speed : 0, current.from);
  };
  // Letting go of a drag must not open or pick a record.
  const guardClick = (event: MouseEvent<HTMLElement>) => {
    if (!suppressClick.current || event.detail === 0) return;
    suppressClick.current = false;
    event.preventDefault();
    event.stopPropagation();
  };
  const handleKey = (event: KeyboardEvent<HTMLElement>) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const from = target.current;
    const next = event.key === "ArrowRight" || event.key === "ArrowDown" ? from + 1
      : event.key === "ArrowLeft" || event.key === "ArrowUp" ? from - 1
        : null;
    const record = event.key === "Home" ? 0 : event.key === "End" ? COUNT - 1 : null;
    if (next === null && record === null) return;
    event.preventDefault();
    if (next !== null) flipTo(next); else flipToRecord(record!);
  };

  const release = musicAlbums[named];
  const current = preview.record === named ? preview : { ...preview, status: "idle" as const, url: undefined };
  const active = current.status === "playing" || current.status === "loading";
  return (
    <div ref={crate} className="crate" role="group" aria-label="Records. Use the arrow keys to flip through them."
      onKeyDown={handleKey} onClickCapture={guardClick} onDragStart={event => event.preventDefault()}
      onPointerDown={startDrag} onPointerMove={moveDrag} onPointerUp={endDrag} onPointerCancel={endDrag} onLostPointerCapture={event => { if (event.target === event.currentTarget) endDrag(event); }}>
      <div className="crate-view">
        <div className="crate-rig">
          {musicAlbums.map((album, index) => {
            const cover = source === "own" ? artwork(album.image) : covers[index];
            return <a key={album.image} ref={node => { sleeves.current[index] = node; }} className="crate-sleeve" href={index === named && current.url || tidalLink(album)} target="_blank" rel="noreferrer"
              tabIndex={index === front ? 0 : -1} aria-hidden={index !== front || undefined} aria-label={`${album.album} by ${album.artist}, on TIDAL`}
              onClick={event => { if (index === front) return; event.preventDefault(); flipToRecord(index); }}>
              {cover ? <img key={cover} src={cover} alt="" width={400} height={400} decoding="async" draggable={false} onLoad={event => { event.currentTarget.dataset.loaded = ""; }}
                onError={() => { if (source === "tidal") setCovers(known => ({ ...known, [index]: null })); }} />
                : cover === null && <span className="crate-title" aria-hidden="true"><span>{album.album}</span><span>{album.artist}</span></span>}
            </a>;
          })}
        </div>
      </div>
      <div className="crate-foot">
        <Caption album={release} />
        <span className="sr-only" aria-live="polite">{release.album} by {release.artist}</span>
        <div className="crate-sound" onPointerDown={event => event.stopPropagation()} onKeyDown={event => event.stopPropagation()}>
          {preview.ready && current.status !== "missing" && (
            <button type="button" onClick={() => sound.current?.toggle(named)} aria-label={active ? "Pause preview" : "Play preview"}>
              <Progress playing={current.status === "playing"} record={named} read={() => sound.current?.progress(named) ?? 0} />
              {active ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />}
            </button>
          )}
          <a href={current.url ?? tidalLink(release)} target="_blank" rel="noreferrer" aria-label={`Listen to ${release.album} on TIDAL`}><TidalLogo /></a>
        </div>
      </div>
    </div>
  );
}
