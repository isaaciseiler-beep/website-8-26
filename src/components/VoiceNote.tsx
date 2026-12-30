import { useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";
import type { Sound } from "@/lib/voice";

let playing: HTMLAudioElement | null = null;
const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;

/** What the visitor said, to play back. It never leaves their browser's memory. */
export default function VoiceNote({ sound }: { sound: Sound }) {
  const audio = useRef<HTMLAudioElement | null>(null);
  const [on, setOn] = useState(false);
  const [at, setAt] = useState(0);

  useEffect(() => () => { audio.current?.pause(); }, []);
  useEffect(() => {
    if (!on) return;
    let frame = 0;
    const follow = () => { setAt(audio.current?.currentTime ?? 0); frame = requestAnimationFrame(follow); };
    follow();
    return () => cancelAnimationFrame(frame);
  }, [on]);

  const toggle = () => {
    if (!audio.current) {
      const player = audio.current = new Audio(sound.url);
      player.onpause = () => setOn(false);
      player.onplay = () => setOn(true);
      player.onended = () => { setOn(false); setAt(0); player.currentTime = 0; };
    }
    const player = audio.current;
    if (!player.paused) { player.pause(); return; }
    if (playing !== player) playing?.pause();
    playing = player;
    void player.play().catch(() => setOn(false));
  };
  const played = at / sound.seconds;

  return (
    <div className="ask-voice">
      <button type="button" onClick={toggle} aria-label={on ? "Pause your voice message" : "Play your voice message"}>
        {on ? <Pause size={18} fill="currentColor" strokeWidth={0} aria-hidden="true" /> : <Play size={18} fill="currentColor" strokeWidth={0} aria-hidden="true" />}
      </button>
      <span className="ask-voice-bars" aria-hidden="true">
        {sound.peaks.map((peak, index) => <i key={index} data-played={at > 0 && index / sound.peaks.length <= played || undefined} style={{ height: `${12 + peak * 88}%` }} />)}
      </span>
      <time>{clock(at || Math.max(1, Math.round(sound.seconds)))}</time>
    </div>
  );
}
