import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type MouseEvent, type PointerEvent } from "react";
import { motion } from "framer-motion";
import Sidebar from "@/components/Sidebar";
import SiteHeader from "@/components/SiteHeader";
import { useIsMobile } from "@/hooks/use-mobile";
import { useMotionPreference, useNavigationMotion } from "@/hooks/useMotionPreference";
import { musicAlbums } from "@/lib/musicAlbums";
import { createRadioSound, type StationTrack } from "@/lib/radioSound";
import { clampStation, dialPercent, easeToward, nearestStation, signalLoss, stationAtPercent, stationFrequency } from "@/lib/radioTuner";
import { useSidebarState } from "@/lib/siteChrome";
import "./music-page.css";

const COUNT = musicAlbums.length;
// One pixel of static per hole in the speaker, which is modelled as a 56 by 56 grid.
const HOLES = 56;
const PITCH = 14;
const SIZE = HOLES * PITCH;
const FM_MARKS = [88, 92, 96, 100, 104, 108];
const AM_MARKS = [53, 60, 70, 90, 120, 160];
const artworkFor = (index: number) => `/music-artwork/${musicAlbums[index].image.split("/").pop()}`;

function speakerHoles() {
  const mask = document.createElement("canvas");
  mask.width = mask.height = SIZE;
  const context = mask.getContext("2d");
  if (!context) return mask;
  for (let row = 0; row < HOLES; row++) {
    for (let column = 0; column < HOLES; column++) {
      context.beginPath();
      context.arc((column + 0.5) * PITCH, (row + 0.5) * PITCH, PITCH * 0.4, 0, Math.PI * 2);
      context.fill();
    }
  }
  return mask;
}

const isReady = (image: HTMLImageElement) => image.complete && image.naturalWidth > 0;

/** Tears the cover into drifting rows of itself and its neighbour, then buries it in static. */
function drawStatic(context: CanvasRenderingContext2D, grain: HTMLCanvasElement, near: HTMLImageElement, far: HTMLImageElement, loss: number) {
  const noise = grain.getContext("2d");
  if (!noise) return;
  const roll = Math.random() * SIZE;
  for (let y = 0; y < SIZE; y += PITCH) {
    const image = Math.random() < loss * 0.5 ? far : near;
    if (!isReady(image)) continue;
    const scale = Math.min(image.naturalWidth, image.naturalHeight) / SIZE;
    const tearing = Math.abs((y - roll + SIZE) % SIZE - 60) < 60 ? 2.6 : 1;
    context.drawImage(image, 0, y * scale, SIZE * scale, PITCH * scale, (Math.random() - 0.5) * 190 * loss * loss * tearing, y, SIZE, PITCH);
  }
  const pixels = noise.createImageData(HOLES, HOLES);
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

/** Shows the cover, or the static around it, only through the holes of the speaker. */
function drawSpeaker(canvas: HTMLCanvasElement, holes: HTMLCanvasElement, grain: HTMLCanvasElement, near: HTMLImageElement, far: HTMLImageElement, loss: number) {
  const context = canvas.getContext("2d");
  if (!context) return;
  context.globalCompositeOperation = "source-over";
  context.clearRect(0, 0, SIZE, SIZE);
  if (loss > 0) drawStatic(context, grain, near, far, loss);
  else if (isReady(near)) {
    const side = Math.min(near.naturalWidth, near.naturalHeight);
    context.drawImage(near, 0, 0, side, side, 0, 0, SIZE, SIZE);
  }
  context.globalCompositeOperation = "destination-in";
  context.drawImage(holes, 0, 0);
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
  const scaleRef = useRef<HTMLDivElement>(null);
  const pointerRef = useRef<HTMLDivElement>(null);
  const position = useRef(0);
  const target = useRef(0);
  const wake = useRef(() => {});
  const drag = useRef<{ id: number; startX: number; x: number; perStation: number; direction: number; moved: boolean } | null>(null);
  const suppressClick = useRef(false);
  const sound = useRef<ReturnType<typeof createRadioSound> | null>(null);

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
    grain.width = grain.height = HOLES;
    const holes = speakerHoles();
    const imageAt = (index: number) => {
      const key = clampStation(index, COUNT);
      let image = images.get(key);
      if (!image) {
        image = new Image();
        image.onload = () => wake.current();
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
      if (canvasRef.current) drawSpeaker(canvasRef.current, holes, grain, imageAt(nearest), imageAt(nearest + (at > nearest ? 1 : -1)), loss);
      if (coverRef.current) coverRef.current.dataset.clear = String(loss === 0);
      if (copyRef.current) copyRef.current.style.opacity = String(1 - loss);
      if (pointerRef.current) pointerRef.current.style.left = `${dialPercent(at)}%`;
      sound.current?.tune(at);
      if (settled) void sound.current?.play(nearest);
      // Static keeps moving while the dial rests between stations; a tuned dial costs nothing.
      if (at !== target.current || loss > 0) schedule(); else previous = 0;
    };
    const schedule = () => { if (!frame && !disposed) frame = requestAnimationFrame(draw); };
    wake.current = schedule;
    schedule();
    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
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
    // On the dial the pointer stays under the finger. Anywhere else a longer pull turns it, for fine tuning.
    const scale = scaleRef.current;
    const onDial = scale?.parentElement?.contains(event.target as Node);
    const perStation = onDial ? scale!.getBoundingClientRect().width * (dialPercent(1) - dialPercent(0)) / 100 : 0;
    drag.current = { id: event.pointerId, startX: event.clientX, x: event.clientX, perStation: perStation || 60, direction: 0, moved: false };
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
    const distance = event.clientX - current.x;
    if (distance) current.direction = distance;
    current.x = event.clientX;
    nudge(distance / current.perStation);
  };
  const endDrag = (event: PointerEvent<HTMLElement>) => {
    const current = drag.current;
    if (!current || current.id !== event.pointerId) return;
    drag.current = null;
    if (current.moved) settle(event.type === "pointerup" ? current.direction : 0);
  };
  // Letting go of a drag must not open the album or pick a station.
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

  const pickStation = (event: MouseEvent<HTMLElement>) => {
    const box = scaleRef.current?.getBoundingClientRect();
    if (disabled || !box?.width) return;
    tuneTo(stationAtPercent((event.clientX - box.left) / box.width * 100, COUNT));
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
          <div className="radio-set">
            <picture>
              <source media="(max-width: 599px) and (orientation: portrait)" srcSet="/radio/radio-tall.webp" width={1000} height={1977} />
              <img className="radio-body" src="/radio/radio-wide.webp" width={1800} height={1797} alt="" draggable={false} />
            </picture>
            <a ref={coverRef} className="radio-speaker" data-clear="true" href={release.spotifyUrl} target="_blank" rel="noreferrer" draggable={false}
              aria-label={`Listen to ${release.album} by ${release.artist} on Spotify`}>
              <canvas ref={canvasRef} width={SIZE} height={SIZE} aria-hidden="true" />
            </a>
            <div className="radio-panel">
              <div className="radio-tuner">
                <button type="button" className="radio-power" aria-label="Sound" aria-pressed={soundOn} onClick={toggleSound}>
                  <span data-lit={soundOn}>On</span>
                  <span data-lit={!soundOn}>Off</span>
                </button>
                <div className="radio-dial" role="slider" tabIndex={0} aria-label="Tune the radio" aria-valuemin={1} aria-valuemax={COUNT}
                  aria-valuenow={station + 1} aria-valuetext={`${release.album} by ${release.artist}`} onClick={pickStation}>
                  <div ref={scaleRef} className="radio-scale" aria-hidden="true">
                    <div ref={pointerRef} className="radio-pointer" />
                    {FM_MARKS.map((mark, index) => (
                      <div key={mark} className="radio-mark" style={{ left: `${dialPercent(mark - stationFrequency(0))}%` }}>
                        <span>{mark}</span>
                        <span className="radio-am">{AM_MARKS[index]}</span>
                      </div>
                    ))}
                    <div className="radio-stations">
                      {musicAlbums.map((item, index) => <i key={item.spotifyUrl + item.album} data-tuned={index === station} style={{ left: `${dialPercent(index)}%` }} />)}
                    </div>
                  </div>
                </div>
                <div className="radio-units" aria-hidden="true"><span>MHz</span><span className="radio-am">x10kHz</span></div>
              </div>
              <div className="radio-tuned" aria-hidden="true"><span>FM</span><span>{stationFrequency(station).toFixed(1)} MHz</span></div>
              <div ref={copyRef} className="radio-copy">
                <h2>{release.album}</h2>
                <p>{release.artist}</p>
              </div>
              <div className="radio-strip">
                {tidalUrl && <a className="radio-credit" href={tidalUrl} target="_blank" rel="noreferrer">Preview from TIDAL</a>}
                <span className="radio-badge" aria-hidden="true">Isaac Seiler</span>
              </div>
            </div>
          </div>
        </main>
      </motion.div>
      <SiteHeader open={sidebarOpen} onToggle={toggleSidebar} searchOpen={searchOpen} onSearchOpen={openSearch} onSearchClose={() => setSearchOpen(false)} />
    </div>
  );
}
