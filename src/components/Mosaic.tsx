import { useEffect, useRef, useState } from "react";
import { useMotionPreference } from "@/hooks/useMotionPreference";
import { PHOTO, startMosaic } from "@/lib/mosaic";
import "./mosaic.css";

/** The owner's portrait in small, equal squares that clear around the pointer. Without WebGL it is simply the photo. */
export default function Mosaic({ alt }: { alt: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const still = useMotionPreference();
  const [state, setState] = useState<"waiting" | "ready" | "plain">("waiting");
  useEffect(() => {
    let stop: (() => void) | null = null, gone = false;
    const photo = new Image();
    photo.onload = () => {
      if (gone || !canvas.current) return;
      stop = startMosaic(canvas.current, photo, { still, onReady: () => setState("ready") });
      if (!stop) setState("plain");
    };
    photo.src = PHOTO.src;
    return () => { gone = true; stop?.(); };
  }, [still]);
  return (
    <div className="mosaic" role="img" aria-label={alt}>
      {state === "plain" ? <img src={PHOTO.src} alt="" draggable={false} /> : <canvas ref={canvas} data-ready={state === "ready" || undefined} />}
    </div>
  );
}
