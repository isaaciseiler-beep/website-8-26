import { useEffect, useState } from "react";

/** Once for each time the site is opened, so coming back to the page doesn't sit through it again. */
let seen = false;
/** In milliseconds: the cards get ready while the line rests, then the line goes and the page comes up. CSS has the same times. */
const READY = 1700;
const DONE = 3350;
const SKIPPED = 300;

/** Whether to open with the intro: not with motion turned off, and not for someone who lands partway down. */
export const opensWithIntro = (still: boolean) => !seen && !still && window.scrollY < 10;

/** One line on an empty page, word by word, and then the first card. Anything a visitor does brings the page straight up. */
export default function Intro({ onReady, onDone }: { onReady: () => void; onDone: () => void }) {
  const [skipped, setSkipped] = useState(false);
  useEffect(() => {
    const ready = window.setTimeout(onReady, READY);
    const done = window.setTimeout(() => { seen = true; onDone(); }, DONE);
    const skip = () => { seen = true; setSkipped(true); onReady(); window.setTimeout(onDone, SKIPPED); stop(); };
    const signs = ["wheel", "touchmove", "pointerdown", "keydown"] as const;
    const stop = () => { window.clearTimeout(ready); window.clearTimeout(done); signs.forEach(sign => window.removeEventListener(sign, skip)); };
    signs.forEach(sign => window.addEventListener(sign, skip, { passive: true }));
    return stop;
  }, [onReady, onDone]);
  return <p className="intro" data-skipped={skipped || undefined}>
    {"Introducing seiler.page v2.0".split(" ").map((word, index) => <span key={word} style={{ "--n": index } as React.CSSProperties}>{word}{" "}</span>)}
  </p>;
}
