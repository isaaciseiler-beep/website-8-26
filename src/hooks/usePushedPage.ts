import { type RefObject, useLayoutEffect, useRef, useState } from "react";
import { motionReduced } from "@/hooks/useMotionPreference";
import { MENU_SLIDE } from "@/lib/motion";

/** The menu's share of the window, and so what is left for the page. It is wider on a phone folded like a book. */
const share = (width: number) => (document.querySelector<HTMLElement>(".site-sidebar-panel")?.getBoundingClientRect().width || width * .3515) / width;
/** The page's own margin. Beside the menu it stays as wide as it was, though everything in it is smaller. */
const EDGE = 24;
/** What it is scaled to, and how far over it goes, to run from where the menu ends to its usual right margin. */
const place = (page: HTMLElement) => {
  const width = document.documentElement.clientWidth || window.innerWidth;
  // An album's strip already fits, so it keeps its size and moves to the middle of the space from where the menu ends to the usual right margin, which it fills
  // unless the window is low.
  if (page.querySelector(".album-photo-grid")) return { scale: 1, left: (width * share(width) - EDGE) / 2 };
  const scale = (width * (1 - share(width)) - EDGE) / (width - 2 * EDGE);
  return { scale, left: width - EDGE - (width - EDGE) * scale };
};
const at = ({ scale, left }: ReturnType<typeof place>, down = 0) => `translate(${left}px, ${down}px) scale(${scale})`;
const FULL = "translate(0px, 0px) scale(1)";
/** How tall the page is at a scale. Its bottom margin stays full size, so it still ends level with the menu bar. */
const tallAt = (page: HTMLElement, scale: number) => page.offsetHeight * scale + EDGE * (1 - scale);
/** It sets off gently and takes its time to land, in step with the menu. */
const TIMING = { ...MENU_SLIDE, fill: "both" as const };

const max = (height: number) => Math.max(0, height - window.innerHeight);

/**
 * Opening the menu makes room for it, with nothing covered or cut off: the whole page scales down as one piece, toward its
 * right margin, and scales back up when the menu closes. While it moves, the page keeps its full height. Once it rests, the
 * height and scroll are traded for their smaller equals in the same frame, so nothing visibly changes. An album keeps its
 * size and only slides over. Pages with the AI pane stay as they are, because the menu takes the pane's place. A new page
 * always arrives at full size: the menu closes as it does.
 */
export function usePushedPage(scene: RefObject<HTMLElement>, open: boolean, path: string) {
  const shown = useRef({ path, pushed: false, resting: false });
  const motion = useRef<Animation | null>(null);

  // Opening a folding phone with the menu out makes room for the page beside it.
  const [roomy, setRoomy] = useState(() => window.innerWidth >= 768);
  useLayoutEffect(() => {
    const check = () => setRoomy(window.innerWidth >= 768);
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);

  useLayoutEffect(() => {
    const page = scene.current;
    const state = shown.current;
    if (!page) return;
    const wide = () => window.innerWidth >= 768;
    const push = open && wide() && !page.querySelector(".home-pane, .beside-menu");
    const arrived = state.path !== path;
    state.path = path;

    const stop = () => { motion.current?.cancel(); motion.current = null; };
    const reset = () => { stop(); page.style.transform = page.style.transformOrigin = page.style.marginBottom = ""; state.resting = false; };
    const fit = () => {
      const spot = place(page);
      page.style.transformOrigin = "0 0";
      page.style.transform = at(spot);
      page.style.marginBottom = `${tallAt(page, spot.scale) - page.offsetHeight}px`;
    };
    const scrollTo = (top: number) => window.scrollTo({ top, behavior: "instant" });
    // The same place in the page, at the other size: the top stays the top and the end stays the end. Whole pixels, so trading one for the other never shows.
    const swap = (scroll: number, toSmall: boolean) => {
      const full = max(page.offsetHeight), small = max(tallAt(page, place(page).scale));
      const [from, to] = toSmall ? [full, small] : [small, full];
      return from ? Math.round(Math.min(1, scroll / from) * to) : 0;
    };
    const rest = (scroll: number) => { stop(); fit(); scrollTo(scroll); state.resting = true; };
    const run = (from: string, to: string, done: () => void) => {
      stop();
      page.style.transformOrigin = "0 0";
      const animation = motion.current = page.animate([{ transform: from }, { transform: to }], TIMING);
      animation.onfinish = done;
    };

    if (arrived) {
      page.getAnimations?.().forEach(animation => animation.cancel());
      reset();
      state.pushed = false;
    } else if (push !== state.pushed) {
      state.pushed = push;
      const still = motionReduced() || !page.animate || !wide();
      // Halfway there it turns around from wherever it is.
      let from = motion.current ? getComputedStyle(page).transform : FULL;
      if (push) {
        const scroll = window.scrollY, shift = scroll - swap(scroll, true);
        if (still) rest(scroll - shift);
        else run(from, at(place(page), shift), () => rest(window.scrollY - shift));
      } else {
        if (state.resting) {
          const now = window.scrollY, scroll = swap(now, false);
          reset();
          scrollTo(scroll);
          from = at(place(page), window.scrollY - now);
        }
        if (still) reset();
        else run(from, FULL, reset);
      }
    }
    if (!state.pushed) return;
    const observer = new ResizeObserver(() => { if (state.resting) fit(); });
    observer.observe(page);
    const resize = () => { if (!wide()) { reset(); state.pushed = false; } };
    window.addEventListener("resize", resize);
    return () => { observer.disconnect(); window.removeEventListener("resize", resize); };
  }, [scene, open, path, roomy]);
}
