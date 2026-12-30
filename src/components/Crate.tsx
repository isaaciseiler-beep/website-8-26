import { type KeyboardEvent, type MouseEvent, type PointerEvent, useCallback, useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";
import { useMotionPreference } from "@/hooks/useMotionPreference";
import { crateDistance, crateRecord, crateRest, crateTravel, PITCH, sleevePose } from "@/lib/crateMotion";
import { musicAlbums, type MusicAlbum } from "@/lib/musicAlbums";
import { createRecordSound, type SoundState } from "@/lib/recordSound";
import "./crate.css";

const COUNT = musicAlbums.length;
/** Records looked up at once, so TIDAL is never flooded. */
const LOOKUPS = 3;
const artwork = (image: string) => image.startsWith("https://i.scdn.co/") ? image : `/music-artwork/${image.split("/").pop()}`;
/** TIDAL's album page once it is known, and a search for the album until then. */
const tidalLink = ({ album, artist }: MusicAlbum) => `https://tidal.com/search?q=${encodeURIComponent(`${artist.split(",")[0]} ${album}`)}`;

/** An endless row of record sleeves, the front one in the middle. It moves only when someone moves it, and plays a preview of the record they land on. */
export default function Crate() {
  const reduced = useMotionPreference();
  const crate = useRef<HTMLDivElement>(null);
  const caption = useRef<HTMLDivElement>(null);
  const sleeves = useRef<(HTMLAnchorElement | null)[]>([]);
  const travel = useRef({ at: 0, speed: 0 });
  const wheeling = useRef(false);
  const target = useRef(0);
  const wake = useRef(() => {});
  const drag = useRef<{ id: number; from: number; start: number; at: number; time: number; moved: boolean } | null>(null);
  const suppressClick = useRef(false);
  const [front, setFront] = useState(0);
  const touched = useRef(false);
  const sound = useRef<ReturnType<typeof createRecordSound> | null>(null);
  const [preview, setPreview] = useState<SoundState>({ ready: false, record: 0, status: "idle" });

  /** Covers come from TIDAL. The site's own copies show only while TIDAL is off, never beside it. */
  const [source, setSource] = useState<"waiting" | "tidal" | "own">("waiting");
  const [covers, setCovers] = useState<Record<number, string | null>>({});
  const asked = useRef(new Set<number>());

  const flipTo = useCallback((stop: number) => { if (Math.round(stop) !== target.current) touched.current = true; target.current = Math.round(stop); wake.current(); }, []);
  /** Flips to a record the short way round. */
  const flipToRecord = (index: number) => {
    flipTo(Math.round(target.current) + crateDistance(index, Math.round(target.current), COUNT));
  };
  const nudge = useCallback((amount: number) => {
    touched.current = true;
    target.current += amount;
    wake.current();
  }, []);
  /** Lets go of the row. It runs on at the speed it had, then finds the nearest record. */
  const settle = useCallback((thrown: boolean, from = target.current) => {
    const moved = target.current - from;
    const rest = crateRest(target.current, thrown ? travel.current.speed : 0);
    // A quarter of the way over counts as meaning it.
    flipTo(rest === Math.round(from) && Math.abs(moved) > 0.25 ? rest + Math.sign(moved) : rest);
  }, [flipTo]);
  useEffect(() => {
    const element = crate.current;
    if (!element) return;
    let frame = 0;
    let previous = 0;
    let width = 0;
    const draw = (time: number) => {
      frame = 0;
      const seconds = previous ? Math.min(time - previous, 40) / 1000 : 0.016;
      previous = time;
      travel.current = reduced ? { at: target.current, speed: 0 } : crateTravel(travel.current, target.current, seconds, Boolean(drag.current?.moved) || wheeling.current);
      const { at } = travel.current;
      const nearest = Math.round(at);
      setFront(crateRecord(at, COUNT));
      sleeves.current.forEach((sleeve, index) => {
        if (!sleeve) return;
        const distance = crateDistance(index, at, COUNT);
        const pose = sleevePose(distance);
        sleeve.style.visibility = pose.visible ? "visible" : "hidden";
        if (!pose.visible) return;
        sleeve.style.transform = `translate3d(${pose.x * width}px, 0, 0) scale(${pose.scale})`;
        sleeve.style.setProperty("--dim", String(pose.dim));
      });
      if (caption.current) caption.current.style.opacity = String(Math.max(0, 1 - Math.max(0, Math.abs(at - nearest) - 0.06) / 0.3));
      const record = crateRecord(at, COUNT);
      if (at !== target.current || wheeling.current) { if (touched.current && at !== target.current) sound.current?.leave(record); schedule(); return; }
      previous = 0;
      if (touched.current && !drag.current) { touched.current = false; sound.current?.land(record); }
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(draw); };
    wake.current = schedule;
    const measure = () => { width = sleeves.current[0]?.offsetWidth || 400; schedule(); };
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
    const wheel = (event: WheelEvent) => {
      // Up and down belongs to the page.
      if (event.ctrlKey || event.metaKey || Math.abs(event.deltaX) <= Math.abs(event.deltaY)) return;
      event.preventDefault();
      const delta = event.deltaX * (event.deltaMode === 1 ? 24 : event.deltaMode === 2 ? 400 : 1);
      nudge(Math.max(-240, Math.min(240, delta)) / ((sleeves.current[0]?.offsetWidth || 400) * PITCH));
      wheeling.current = true;
      clearTimeout(release);
      release = setTimeout(() => { wheeling.current = false; settle(false); }, 110);
    };
    element.addEventListener("wheel", wheel, { passive: false });
    return () => { element.removeEventListener("wheel", wheel); clearTimeout(release); };
  }, [nudge, settle]);

  const startDrag = (event: PointerEvent<HTMLElement>) => {
    suppressClick.current = false;
    if (!event.isPrimary || event.pointerType === "mouse" && event.button !== 0) return;
    const at = event.clientX;
    drag.current = { id: event.pointerId, from: target.current, start: at, at, time: event.timeStamp, moved: false };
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
    current.at = at;
    current.time = event.timeStamp;
    nudge(distance / ((sleeves.current[0]?.offsetWidth || 400) * PITCH));
  };
  const endDrag = (event: PointerEvent<HTMLElement>) => {
    const current = drag.current;
    if (!current || current.id !== event.pointerId) return;
    drag.current = null;
    settle(current.moved && event.type === "pointerup" && event.timeStamp - current.time < 90, current.from);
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
    const from = Math.round(target.current);
    const next = event.key === "ArrowRight" || event.key === "ArrowDown" ? from + 1
      : event.key === "ArrowLeft" || event.key === "ArrowUp" ? from - 1
        : null;
    const record = event.key === "Home" ? 0 : event.key === "End" ? COUNT - 1 : null;
    if (next === null && record === null) return;
    event.preventDefault();
    if (next !== null) flipTo(next); else flipToRecord(record!);
  };

  const release = musicAlbums[front];
  const current = preview.record === front ? preview : { ...preview, status: "idle" as const, url: undefined };
  const active = current.status === "playing" || current.status === "loading";
  return (
    <div ref={crate} className="crate" role="group" aria-label="Records. Use the arrow keys to flip through them."
      onKeyDown={handleKey} onClickCapture={guardClick} onDragStart={event => event.preventDefault()}
      onPointerDown={startDrag} onPointerMove={moveDrag} onPointerUp={endDrag} onPointerCancel={endDrag} onLostPointerCapture={event => { if (event.target === event.currentTarget) endDrag(event); }}>
      <div className="crate-view">
        <div className="crate-rig">
          {musicAlbums.map((album, index) => {
            const cover = source === "own" ? artwork(album.image) : covers[index];
            return <a key={album.image} ref={node => { sleeves.current[index] = node; }} className="crate-sleeve" href={index === front && current.url || tidalLink(album)} target="_blank" rel="noreferrer"
              tabIndex={index === front ? 0 : -1} aria-hidden={index !== front || undefined} aria-label={`${album.album} by ${album.artist}, on TIDAL`}
              onClick={event => { if (index === front) return; event.preventDefault(); flipToRecord(index); }}>
              {cover ? <img key={cover} src={cover} alt="" width={400} height={400} decoding="async" draggable={false} onLoad={event => { event.currentTarget.dataset.loaded = ""; }}
                onError={() => { if (source === "tidal") setCovers(known => ({ ...known, [index]: null })); }} />
                : cover === null && <span className="crate-title" aria-hidden="true"><span>{album.album}</span><span>{album.artist}</span></span>}
              <span className="crate-shade" aria-hidden="true"><span /></span>
            </a>;
          })}
        </div>
      </div>
      <div className="crate-foot">
        <div ref={caption} className="crate-caption">
          <p>{release.album}</p>
          <p>{release.artist}</p>
        </div>
        <span className="sr-only" aria-live="polite">{release.album} by {release.artist}</span>
      {preview.ready && (
        <div className="crate-sound" onPointerDown={event => event.stopPropagation()} onKeyDown={event => event.stopPropagation()}>
          <button type="button" disabled={current.status === "missing"} onClick={() => sound.current?.toggle(front)} aria-label={active ? "Pause preview" : current.status === "missing" ? "No preview for this record" : "Play preview"}>
            {active ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />}
          </button>
          <a href={current.url ?? tidalLink(release)} target="_blank" rel="noreferrer" aria-label={`Listen to ${release.album} on TIDAL`}>
            <svg viewBox="0 3.9 24 16.2" aria-hidden="true"><path fill="currentColor" d="M12.012 3.992L8.008 7.996 4.004 3.992 0 7.996 4.004 12l4.004-4.004L12.012 12l-4.004 4.004 4.004 4.004 4.004-4.004L12.012 12l4.004-4.004-4.004-4.004zM16.042 7.996l3.979-3.979L24 7.996l-3.979 3.979z" /></svg>
            {current.status === "missing" ? "No preview on TIDAL" : "TIDAL"}
          </a>
        </div>
      )}
      </div>
    </div>
  );
}
