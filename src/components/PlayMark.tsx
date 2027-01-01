import { motion } from "framer-motion";
import { useMotionPreference } from "@/hooks/useMotionPreference";
import "./play-mark.css";

/** Two halves of a triangle, side by side, that become two bars. Point for point, so they can move from one to the other. */
const PLAY = ["M8 5.6L13.25 8.8L13.25 15.2L8 18.4Z", "M13.25 8.8L18.5 12L18.5 12L13.25 15.2Z"];
const PAUSE = ["M7.4 6.2L8.9 6.2L8.9 17.8L7.4 17.8Z", "M15.1 6.2L16.6 6.2L16.6 17.8L15.1 17.8Z"];
const EASE: [number, number, number, number] = [.3, 0, .1, 1];

/** The one play button on the site: only the mark, with soft corners and nothing behind it. Play folds into pause. */
export default function PlayMark({ playing = false }: { playing?: boolean }) {
  const reduced = useMotionPreference();
  return (
    <svg className="play-mark" viewBox="0 0 24 24" aria-hidden="true">
      {(playing ? PAUSE : PLAY).map((d, half) => <motion.path key={half} initial={false} animate={{ d }} transition={{ duration: reduced ? 0 : .32, ease: EASE }} />)}
    </svg>
  );
}
