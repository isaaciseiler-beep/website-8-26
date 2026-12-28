import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type MouseEvent, type PointerEvent } from "react";
import { motion } from "framer-motion";
import { Volume2, VolumeX } from "lucide-react";
import Sidebar from "@/components/Sidebar";
import SiteHeader from "@/components/SiteHeader";
import { useIsMobile } from "@/hooks/use-mobile";
import { useMotionPreference, useNavigationMotion } from "@/hooks/useMotionPreference";
import { musicAlbums } from "@/lib/musicAlbums";
import { createRadioSound, type StationTrack } from "@/lib/radioSound";
import { clampStation, easeToward, nearestStation, signalLoss } from "@/lib/radioTuner";
import { useSidebarState } from "@/lib/siteChrome";
import "./music-page.css";

const COUNT = musicAlbums.length;
const SIZE = 640;
const GRAIN = 160;
const ROW = 5;
const artworkFor = (index: number) => `/music-artwork/${musicAlbums[index].image.split("/").pop()}`;

/** Tears the cover into drifting rows of itself and its neighbour, then buries it in static. */
function drawStatic(canvas: HTMLCanvasElement, grain: HTMLCanvasElement, near: HTMLImageElement, far: HTMLImageElement, loss: number) {
  const context = canvas.getContext("2d");
  const noise = grain.getContext("2d");
  if (!context || !noise) return;
  const roll = Math.random() * SIZE;
  for (let y = 0; y < SIZE; y += ROW) {
    const image = Math.random() < loss * 0.5 ? far : near;
    if (!image.complete || !image.naturalWidth) continue;
    const scale = Math.min(image.naturalWidth, image.naturalHeight) / SIZE;
    const tearing = Math.abs((y - roll + SIZE) % SIZE - 60) < 60 ? 2.6 : 1;
    context.drawImage(image, 0, y * scale, SIZE * scale, ROW * scale, (Math.random() - 0.5) * 190 * loss * loss * tearing, y, SIZE, ROW);
  }
  const pixels = noise.createImageData(GRAIN, GRAIN);
  const values = new Uint32Array(pixels.data.buffer);
  for (let index = 0; index < values.length; index++) {
    const level = Math.random() * 256 | 0;
    values[index] = Math.random() < loss * 0.8 ? (255 << 24 | level << 16 | level << 8 | level) >>> 0 : 0;
  }
  noise.putImageData(pixels, 0, 0);
  context.imageSmoothingEnabled = false;
  context.drawImage(grain, 0, 0, SIZE, SIZE);
  context.imageSmoothingEnabled = true;
}

export default function MusicPage() {
  const [sidebarOpen, setSidebarOpen] = useSidebarState();
  const [searchOpen, setSearchOpen] = useState(false);
  const [station, setStation] = useState(0);
  const [soundOn, setSoundOn] = useState(false);
  const [preview, setPreview] = useState<{ station: number; track: StationTrack | null } | null>(null);
  const navigationMotion = useNavigationMotion(sidebarOpen || searchOpen);
  const isMobile = useIsMobile();
  const reducedMotion = useMotionPreference();
  const disabled = sidebarOpen || searchOpen;

  const frameRef = useRef<HTMLElement>(null);
  const coverRef = useRef<HTMLAnchorElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const copyRef = useRef<HTMLDivElement>(null);
  const namesRef = useRef<HTMLUListElement>(null);
  const ticksRef = useRef<HTMLDivElement>(null);
  const position = useRef(0);
  const target = useRef(0);
  const wake = useRef(() => {});
  const drag = useRef<{ id: number; startX: number; x: number; direction: number; moved: boolean } | null>(null);
  const suppressClick = useRef(false);
  const sound = useRef<ReturnType<typeof createRadioSound> | null>(null);

  const gap = () => window.innerWidth < 600 ? 150 : 190;
  const tuneTo = useCallback((next: number) => { target.current = clampStation(next, COUNT); wake.current(); }, []);
  const settle = useCallback((direction: number) => tuneTo(nearestStation(target.current, direction, COUNT)), [tuneTo]);
  const nudge = useCallback((stations: number) => {
    target.current = Math.max(-0.25, Math.min(COUNT - 0.75, target.current + stations));
    wake.current();
  }, []);

  useEffect(() => {
    const radio = createRadioSound((index, track) => setPreview({ station: index, track }));
    sound.current = radio;
    return () => { radio.dispose(); sound.current = null; };
  }, []);

  useEffect(() => {
    let frame = 0;
    let previous = 0;
    let disposed = false;
    const images = new Map<number, HTMLImageElement>();
    const grain = document.createElement("canvas");
    grain.width = grain.height = GRAIN;
    const imageAt = (index: number) => {
      const key = clampStation(index, COUNT);
      let image = images.get(key);
      if (!image) {
        image = new Image();
        image.src = artworkFor(key);
        images.set(key, image);
      }
      return image;
    };
    const draw = (time: number) => {
      frame = 0;
      if (disposed) return;
      const seconds = previous ? Math.min(time - previous, 40) / 1000 : 0.016;
      previous = time;
      position.current = reducedMotion ? target.current : easeToward(position.current, target.current, seconds, drag.current ? 24 : 6);
      const at = position.current;
      const nearest = clampStation(Math.round(at), COUNT);
      const loss = reducedMotion ? 0 : signalLoss(at);
      const settled = at === target.current && Number.isInteger(at);
      setStation(nearest);
      for (let index = nearest - 1; index <= nearest + 1; index++) imageAt(index);
      if (loss > 0 && canvasRef.current) drawStatic(canvasRef.current, grain, imageAt(nearest), imageAt(nearest + (at > nearest ? 1 : -1)), loss);
      if (coverRef.current) coverRef.current.dataset.clear = String(loss === 0);
      if (copyRef.current) copyRef.current.style.opacity = String(1 - loss);
      const shift = -at * gap();
      if (namesRef.current) namesRef.current.style.transform = `translateX(${shift}px)`;
      if (ticksRef.current) ticksRef.current.style.backgroundPositionX = `calc(50cqw + ${shift}px)`;
      sound.current?.tune(at);
      if (settled) void sound.current?.play(nearest);
      // Static keeps moving while the dial rests between stations; a tuned dial costs nothing.
      if (at !== target.current || loss > 0) schedule(); else previous = 0;
    };
    const schedule = () => { if (!frame && !disposed) frame = requestAnimationFrame(draw); };
    wake.current = schedule;
    window.addEventListener("resize", schedule);
    schedule();
    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", schedule);
      wake.current = () => {};
    };
  }, [reducedMotion]);

  useEffect(() => {
    const bodyOverflow = document.body.style.overflow;
    const rootOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = bodyOverflow;
      document.documentElement.style.overflow = rootOverflow;
    };
  }, []);

  useEffect(() => {
    if (!disabled) return;
    drag.current = null;
    settle(0);
  }, [disabled, settle]);

  useEffect(() => {
    const frame = frameRef.current;
    if (!frame) return;
    let release: ReturnType<typeof setTimeout> | undefined;
    const wheel = (event: WheelEvent) => {
      if (event.ctrlKey) return;
      event.preventDefault();
      if (disabled) return;
      const raw = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
      const delta = raw * (event.deltaMode === 1 ? 24 : event.deltaMode === 2 ? 400 : 1);
      nudge(Math.max(-160, Math.min(160, delta)) / 600);
      clearTimeout(release);
      release = setTimeout(() => settle(delta), 170);
    };
    frame.addEventListener("wheel", wheel, { passive: false });
    return () => { frame.removeEventListener("wheel", wheel); clearTimeout(release); };
  }, [disabled, nudge, settle]);

  const startDrag = (event: PointerEvent<HTMLElement>) => {
    suppressClick.current = false;
    if (disabled || !event.isPrimary || (event.pointerType === "mouse" && event.button !== 0)) return;
    drag.current = { id: event.pointerId, startX: event.clientX, x: event.clientX, direction: 0, moved: false };
  };
  const moveDrag = (event: PointerEvent<HTMLElement>) => {
    const current = drag.current;
    if (!current || current.id !== event.pointerId) return;
    if (!current.moved) {
      if (Math.abs(event.clientX - current.startX) < 6) return;
      current.moved = true;
      suppressClick.current = true;
      event.currentTarget.setPointerCapture?.(event.pointerId);
    }
    const distance = current.x - event.clientX;
    if (distance) current.direction = distance;
    current.x = event.clientX;
    nudge(distance / gap());
  };
  const endDrag = (event: PointerEvent<HTMLElement>) => {
    const current = drag.current;
    if (!current || current.id !== event.pointerId) return;
    drag.current = null;
    if (current.moved) settle(event.type === "pointerup" ? current.direction : 0);
  };
  // Letting go of the dial over the cover or a name must not open or pick it.
  const guardClick = (event: MouseEvent<HTMLElement>) => {
    if (!suppressClick.current || event.detail === 0) return;
    suppressClick.current = false;
    event.preventDefault();
    event.stopPropagation();
  };

  const handleKey = (event: KeyboardEvent<HTMLElement>) => {
    if (disabled || event.altKey || event.ctrlKey || event.metaKey) return;
    const from = Math.round(target.current);
    const next = event.key === "ArrowRight" || event.key === "ArrowUp" ? from + 1
      : event.key === "ArrowLeft" || event.key === "ArrowDown" ? from - 1
        : event.key === "Home" ? 0 : event.key === "End" ? COUNT - 1 : null;
    if (next === null) return;
    event.preventDefault();
    tuneTo(next);
  };

  const toggleSound = () => {
    const radio = sound.current;
    if (!radio) return;
    setSoundOn(radio.toggle());
    wake.current();
  };
  const toggleSidebar = () => { setSearchOpen(false); setSidebarOpen(open => !open); };
  const openSearch = () => { setSidebarOpen(false); setSearchOpen(true); };

  const release = musicAlbums[station];
  const tidalUrl = soundOn && preview?.station === station ? preview.track?.url : undefined;

  return (
    <div className="radio-page bg-background text-foreground">
      <Sidebar open={sidebarOpen} onToggle={toggleSidebar} onClose={() => setSidebarOpen(false)} onSearchOpen={openSearch} showToggle={false} />
      <motion.div className="radio-shell"
        animate={{ marginLeft: sidebarOpen && !isMobile ? 200 : 0, marginRight: searchOpen && !isMobile ? 200 : 0,
          width: !isMobile && (sidebarOpen || searchOpen) ? "calc(100% - 200px)" : "100%" }} transition={navigationMotion}>
        <main ref={frameRef} className="radio-frame" aria-label="Music" onKeyDown={handleKey} onClickCapture={guardClick}
          onPointerDown={startDrag} onPointerMove={moveDrag} onPointerUp={endDrag} onPointerCancel={endDrag} onLostPointerCapture={endDrag}>
          <h1 className="sr-only">What I'm listening to</h1>
          <div className="radio-station">
            <a ref={coverRef} className="radio-cover" data-clear="true" href={release.spotifyUrl} target="_blank" rel="noreferrer" draggable={false}
              aria-label={`Listen to ${release.album} by ${release.artist} on Spotify`}>
              <img src={artworkFor(station)} alt="" draggable={false} />
              <canvas ref={canvasRef} width={SIZE} height={SIZE} aria-hidden="true" />
            </a>
            <div ref={copyRef} className="radio-copy">
              <h2>{release.album}</h2>
              <p>{release.artist}</p>
            </div>
            <div className="radio-controls">
              <button type="button" className="radio-sound" aria-pressed={soundOn} onClick={toggleSound}>
                {soundOn ? <Volume2 size={16} aria-hidden="true" /> : <VolumeX size={16} aria-hidden="true" />}
                Sound
              </button>
              {tidalUrl && <a className="radio-credit" href={tidalUrl} target="_blank" rel="noreferrer">Preview from TIDAL</a>}
            </div>
          </div>
          <div className="radio-dial" role="slider" tabIndex={0} aria-label="Tune the radio" aria-valuemin={1} aria-valuemax={COUNT}
            aria-valuenow={station + 1} aria-valuetext={`${release.album} by ${release.artist}`}>
            <div ref={ticksRef} className="radio-ticks" />
            <ul ref={namesRef} className="radio-names">
              {musicAlbums.map((item, index) => (
                <li key={item.spotifyUrl + item.album} data-tuned={index === station} style={{ left: `calc(var(--station-gap) * ${index})` }}
                  onClick={() => { if (!disabled) tuneTo(index); }}>
                  {item.artist.split(",")[0]}
                </li>
              ))}
            </ul>
            <div className="radio-needle" />
          </div>
        </main>
      </motion.div>
      <SiteHeader open={sidebarOpen} onToggle={toggleSidebar} searchOpen={searchOpen} onSearchOpen={openSearch} onSearchClose={() => setSearchOpen(false)} />
    </div>
  );
}
