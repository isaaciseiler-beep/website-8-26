import { useEffect, useRef, useState } from "react";
import { ChevronRight } from "lucide-react";
import "@/components/arrow-button.css";
import { motionReduced } from "@/hooks/useMotionPreference";

const WAIT_MS = 2000;
/** A scroll this small is the page settling, not someone reading on. */
const MOVED = 8;

/** Comes up on the opening picture when nobody has scrolled yet, and leaves for good once they do. */
export default function ReadMore() {
  const button = useRef<HTMLButtonElement>(null);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const leave = () => {
      if (scrollY <= MOVED) return;
      window.clearTimeout(timer);
      window.removeEventListener("scroll", leave);
      setShown(false);
    };
    const timer = window.setTimeout(() => { if (scrollY <= MOVED) setShown(true); }, WAIT_MS);
    window.addEventListener("scroll", leave, { passive: true });
    return () => { window.clearTimeout(timer); window.removeEventListener("scroll", leave); };
  }, []);

  const read = () => {
    const story = button.current?.closest(".project-opening")?.nextElementSibling as HTMLElement | null;
    if (!story) return;
    story.tabIndex = -1;
    story.focus({ preventScroll: true });
    story.scrollIntoView({ behavior: motionReduced() ? "instant" : "smooth", block: "start" });
  };

  return <button ref={button} type="button" className="arrow-button project-read-more" data-shown={shown || undefined} onClick={read}>
    Read more<span className="arrow-button-window" aria-hidden="true"><ChevronRight strokeWidth={2.1} /><ChevronRight strokeWidth={2.1} /></span>
  </button>;
}
