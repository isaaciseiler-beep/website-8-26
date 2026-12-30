import { type MutableRefObject, useEffect, useRef } from "react";
import { useMotionPreference } from "@/hooks/useMotionPreference";

export type VoiceStage = "off" | "asking" | "listening" | "writing";
export interface Voice { level: number; tone: [low: number, middle: number, high: number] }

/** Each strand follows one part of the voice. Low sounds make long swells, high ones quick ripples. */
const STRANDS = [
  { tone: 0, waves: 1.3, speed: 1.5, tall: 1, fill: .2, line: .5 },
  { tone: 0, waves: 1.9, speed: -1.1, tall: .72, fill: .14, line: .28 },
  { tone: 1, waves: 2.7, speed: 2.3, tall: .84, fill: .18, line: 1 },
  { tone: 1, waves: 3.6, speed: -2.9, tall: .56, fill: .12, line: .4 },
  { tone: 2, waves: 5.4, speed: 4.1, tall: .5, fill: .16, line: .7 },
] as const;
const FADE_MS = 420;

/** The voice, drawn across the bar as woven strands. When it stops, they pull taut into one line and a light runs along it until the words arrive. */
export default function VoiceWave({ stage, voice }: { stage: VoiceStage; voice: MutableRefObject<Voice> }) {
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
    let width = 0, height = 0, ink = "255 255 255";
    // Drawn out from the mic, and how far the strands have been pulled taut.
    let reach = 0, taut = 0, run = 0;
    const heights = STRANDS.map(() => 0);

    const measure = () => {
      const scale = Math.min(window.devicePixelRatio || 1, 2);
      width = element.clientWidth;
      height = element.clientHeight;
      element.width = Math.round(width * scale);
      element.height = Math.round(height * scale);
      context.setTransform(scale, 0, 0, scale, 0, 0);
    };
    const draw = (time: number) => {
      frame = 0;
      const seconds = last ? Math.min(time - last, 50) / 1000 : 0;
      last = time;
      const now = live.current;
      if (now === "off") { ended ||= time; if (time - ended > FADE_MS) { last = ended = reach = taut = run = 0; heights.fill(0); context.clearRect(0, 0, width, height); return; } }
      else ended = 0;
      const ease = (from: number, to: number, pace: number) => from + (to - from) * (1 - Math.exp(-pace * seconds));
      const { level, tone } = voice.current;
      reach = reduced ? 1 : ease(reach, 1, 7);
      taut = ease(taut, now === "listening" ? 0 : 1, 9);
      if (!reduced) clock += seconds * (.7 + level * 1.1);
      run = now === "writing" || now === "asking" ? run + seconds : 0;

      context.clearRect(0, 0, width, height);
      const middle = height / 2;
      const end = width * reach;
      const slack = 1 - taut;
      STRANDS.forEach((strand, index) => {
        const heard = Math.min(1, tone[strand.tone] * .9 + level * .65) * Math.min(1, level * 5);
        // Up at once with the voice, and down slowly after it.
        heights[index] = ease(heights[index], heard, heard > heights[index] ? 22 : 6);
        const tall = (height * .43) * strand.tall * (.09 + .91 * heights[index]) * slack;
        if (tall < .4) return;
        const path = new Path2D();
        for (let x = 0; x < end; x += 2) {
          const at = x / width;
          // Still at both ends, fullest where a slow swell passes.
          const hold = Math.sin(Math.PI * Math.min(1, x / end)) ** 1.6 * (.72 + .28 * Math.sin(at * 5 - clock * strand.speed * .6 + index * 2));
          const y = middle + tall * hold * Math.sin(at * Math.PI * 2 * strand.waves - clock * strand.speed + index * 1.7);
          if (x) path.lineTo(x, y); else path.moveTo(x, y);
        }
        context.strokeStyle = `rgb(${ink} / ${strand.line})`;
        context.lineWidth = strand.line === 1 ? 1.6 : 1;
        context.stroke(path);
        path.lineTo(end, middle);
        path.lineTo(0, middle);
        context.fillStyle = `rgb(${ink} / ${strand.fill * (.35 + .65 * heights[index])})`;
        context.fill(path);
      });
      if (taut > .02) {
        const line = context.createLinearGradient(0, 0, width, 0);
        const ends = (alpha: number) => `rgb(${ink} / ${alpha * taut})`;
        line.addColorStop(0, ends(0)); line.addColorStop(.12, ends(.3)); line.addColorStop(.88, ends(.3)); line.addColorStop(1, ends(0));
        context.fillStyle = line;
        context.fillRect(0, middle - .5, end, 1);
        // The light swings from end to end, slowing as it turns.
        const light = width * (reduced ? .5 : .5 - .42 * Math.cos(run * 2.6));
        const spread = width * .16;
        const shine = context.createLinearGradient(light - spread, 0, light + spread, 0);
        shine.addColorStop(0, ends(0)); shine.addColorStop(.5, ends(1)); shine.addColorStop(1, ends(0));
        context.fillStyle = shine;
        context.fillRect(Math.max(0, light - spread), middle - .9, Math.min(end, light + spread) - Math.max(0, light - spread), 1.8);
      }
      frame = requestAnimationFrame(draw);
    };
    wake.current = () => {
      ink = document.documentElement.classList.contains("dark") ? "255 255 255" : "0 0 0";
      measure();
      if (!frame) frame = requestAnimationFrame(draw);
    };
    const resize = new ResizeObserver(() => { if (frame) measure(); });
    resize.observe(element);
    if (live.current !== "off") wake.current();
    return () => { resize.disconnect(); cancelAnimationFrame(frame); wake.current = () => {}; };
  }, [reduced, voice]);

  useEffect(() => { if (stage !== "off") wake.current(); }, [stage]);

  return <canvas ref={canvas} className="ask-box-wave" data-on={stage !== "off" || undefined} aria-hidden="true" />;
}
