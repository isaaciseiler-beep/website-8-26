import { type RefObject, useLayoutEffect, useRef, useState } from "react";
import { motionReduced } from "@/hooks/useMotionPreference";

/** The menu's share of the window, and so what is left for the page. It is wider on a phone folded like a book. */
const share = (width: number) => (document.querySelector<HTMLElement>(".site-sidebar-panel")?.offsetWidth || width * .37) / width;
/** The page's own margin. Beside the menu it stays as wide as it was, though everything in it is smaller. */
const EDGE = 24;
/** What it is scaled to, and how far over it goes, to run from just past the menu to its usual right margin. */
const place = (page: HTMLElement) => {
  const width = document.documentElement.clientWidth || window.innerWidth;
  // An album's strip already fits, so it keeps its size and moves to the middle of the space from just past the menu to the usual right margin, which it fills
  // unless the window is low.
  if (page.querySelector(".album-photo-grid")) return { scale: 1, left: (width * share(width) + 8 - EDGE) / 2 };
  const scale = (width * (1 - share(width)) - EDGE - 8) / (width - 2 * EDGE);
  return { scale, left: width - EDGE - (width - EDGE) * scale };
};
const at = ({ scale, left }: ReturnType<typeof place>, down = 0) => `translate(${left}px, ${down}px) scale(${scale})`;
/** How tall the page is at a scale. Its bottom margin stays full size, so it still ends level with the menu bar. */
const tallAt = (page: HTMLElement, scale: number) => page.offsetHeight * scale + EDGE * (1 - scale);
const TIMING = { duration: 420, easing: "cubic-bezier(.2, .78, .22, 1)", fill: "both" as const };

const max = (height: number) => Math.max(0, height - window.innerHeight);

/**
 * Opening the menu moves the whole page over and shrinks it to fit beside it, with nothing covered or cut off.
 * While it moves, the page keeps its full height. Once it rests, the height and scroll are traded for their smaller
 * equals in the same frame, so scrolling works as usual and nothing visibly changes. An album only moves over, at the
 * same size. Pages with the AI pane stay as
 * they are, because the menu takes the pane's place.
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

    const clear = () => {
      motion.current?.cancel();
      motion.current = null;
      page.style.transform = page.style.transformOrigin = page.style.marginBottom = "";
      state.pushed = state.resting = false;
    };
    const fit = () => {
      const spot = place(page);
      page.style.transform = at(spot);
      page.style.marginBottom = `${tallAt(page, spot.scale) - page.offsetHeight}px`;
    };
    const rest = (scroll: number) => {
      motion.current?.cancel();
      motion.current = null;
      page.style.transformOrigin = "0 0";
      fit();
      window.scrollTo({ top: scroll, behavior: "instant" });
      state.pushed = state.resting = true;
    };
    // The same place in the page, at the other size: the top stays the top and the end stays the end.
    const small = (scroll: number) => { const tall = max(page.offsetHeight); return tall ? scroll / tall * max(tallAt(page, place(page).scale)) : 0; };
    const large = (scroll: number) => { const tall = max(tallAt(page, place(page).scale)); return tall ? scroll / tall * max(page.offsetHeight) : 0; };

    if (arrived) {
      clear();
      if (push) rest(small(window.scrollY));
    } else if (push && !state.pushed) {
      const from = motion.current ? getComputedStyle(page).transform : "translate(0px, 0px) scale(1)";
      const scroll = window.scrollY;
      const shift = scroll - small(scroll);
      state.pushed = true;
      if (motionReduced() || !page.animate) rest(small(scroll));
      else {
        motion.current?.cancel();
        page.style.transformOrigin = "0 0";
        const run = motion.current = page.animate([{ transform: from }, { transform: at(place(page), shift) }], TIMING);
        run.onfinish = () => rest(window.scrollY - shift);
      }
    } else if (!push && state.pushed) {
      let from = getComputedStyle(page).transform;
      if (state.resting) {
        const now = window.scrollY;
        const scroll = large(now);
        page.style.marginBottom = page.style.transform = "";
        window.scrollTo({ top: scroll, behavior: "instant" });
        from = at(place(page), scroll - now);
      }
      state.pushed = state.resting = false;
      motion.current?.cancel();
      motion.current = null;
      if (motionReduced() || !page.animate || !wide()) clear();
      else {
        const run = motion.current = page.animate([{ transform: from }, { transform: "translate(0px, 0px) scale(1)" }], TIMING);
        run.onfinish = clear;
      }
    }
    if (!push) return;
    const observer = new ResizeObserver(() => { if (state.resting) fit(); });
    observer.observe(page);
    const resize = () => { if (!wide()) clear(); };
    window.addEventListener("resize", resize);
    return () => { observer.disconnect(); window.removeEventListener("resize", resize); };
  }, [scene, open, path, roomy]);
}
