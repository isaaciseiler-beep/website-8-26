import { type MutableRefObject, useEffect, useRef } from "react";
import { useMotionPreference } from "@/hooks/useMotionPreference";

export type VoiceStage = "off" | "asking" | "listening" | "writing";

/** Outlasts the fade in ask-box.css, so the line never vanishes early. */
const FADE_MS = 420;
/** In pixels, so a phone shows fewer swells instead of tighter ones. */
const SWELL = 190;

/** The voice as one line: flat when it's quiet, a soft swell when someone speaks. While the words are written down it rests flat and breathes. */
export default function VoiceWave({ stage, level }: { stage: VoiceStage; level: MutableRefObject<number> }) {
  const reduced = useMotionPreference();
  const canvas = useRef<HTMLCanvasElement>(null);
  const live = useRef(stage);
  const wake = useRef(() => {});
  live.current = stage;

  useEffect(() => {
    const element = canvas.current;
    const context = element?.getContext?.("2d");
    if (!element || !context) return;
    let frame = 0, last = 0, clock = 0, ended = 0;
    let width = 0, height = 0;
    let ink: CanvasGradient | string = "";
    // The height follows the voice twice over, so it never starts or stops with a jolt.
    let heard = 0, tall = 0, rest = 1;

    const measure = () => {
      const scale = Math.min(window.devicePixelRatio || 1, 2);
      width = element.clientWidth;
      height = element.clientHeight;
      element.width = Math.round(width * scale);
      element.height = Math.round(height * scale);
      context.setTransform(scale, 0, 0, scale, 0, 0);
      context.lineWidth = 1.75;
      context.lineJoin = "round";
      const color = document.documentElement.classList.contains("dark") ? "255 255 255" : "0 0 0";
      const fade = context.createLinearGradient(0, 0, width, 0);
      [[0, 0], [.18, 1], [.82, 1], [1, 0]].forEach(([at, alpha]) => fade.addColorStop(at, `rgb(${color} / ${alpha})`));
      ink = fade;
    };
    const draw = (time: number) => {
      frame = 0;
      const seconds = last ? Math.min(time - last, 50) / 1000 : 0;
      last = time;
      const now = live.current;
      if (now !== "off") ended = 0;
      else {
        ended ||= time;
        if (time - ended > FADE_MS) { last = ended = clock = heard = tall = 0; rest = 1; context.clearRect(0, 0, width, height); return; }
      }
      const ease = (from: number, to: number, pace: number) => from + (to - from) * (1 - Math.exp(-pace * seconds));
      const loud = now === "listening" ? level.current ** .7 : 0;
      heard = ease(heard, loud, loud > heard ? 16 : 3.5);
      tall = ease(tall, heard, 12);
      rest = ease(rest, now === "listening" ? 0 : 1, 6);
      if (!reduced) clock += seconds;

      context.clearRect(0, 0, width, height);
      context.globalAlpha = 1 - rest * (reduced ? .5 : .5 + .2 * Math.cos(clock * 3));
      context.strokeStyle = ink;
      context.beginPath();
      for (let x = 0; x <= width; x += 2) {
        const turn = x / SWELL * Math.PI * 2;
        // Two slow swells that drift the same way, so it never repeats like a diagram.
        const swell = .72 * Math.sin(turn - clock * 4.2) + .28 * Math.sin(turn * 1.62 - clock * 5.6);
        const y = height / 2 + height * .4 * tall * Math.sin(Math.PI * x / width) ** 2 * swell;
        if (x) context.lineTo(x, y); else context.moveTo(x, y);
      }
      context.stroke();
      frame = requestAnimationFrame(draw);
    };
    wake.current = () => { measure(); if (!frame) frame = requestAnimationFrame(draw); };
    const resize = new ResizeObserver(() => { if (frame) measure(); });
    resize.observe(element);
    if (live.current !== "off") wake.current();
    return () => { resize.disconnect(); cancelAnimationFrame(frame); wake.current = () => {}; };
  }, [reduced, level]);

  useEffect(() => { if (stage !== "off") wake.current(); }, [stage]);

  return <canvas ref={canvas} className="ask-box-wave" data-on={stage !== "off" || undefined} aria-hidden="true" />;
}
