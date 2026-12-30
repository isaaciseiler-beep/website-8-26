import { type RefObject, useLayoutEffect, useRef } from "react";
import { motionReduced } from "@/hooks/useMotionPreference";

/** The menu's share of the window, and so what is left for the page. */
const MENU = 0.37;
const SCALE = 1 - MENU;
const REST = `translate(${MENU * 100}%, 0px) scale(${SCALE})`;
const TIMING = { duration: 560, easing: "cubic-bezier(.32, .72, 0, 1)", fill: "both" as const };

const max = (height: number) => Math.max(0, height - window.innerHeight);

/**
 * Opening the menu moves the whole page over and shrinks it to fit beside it, with nothing covered or cut off.
 * While it moves, the page keeps its full height. Once it rests, the height and scroll are traded for their smaller
 * equals in the same frame, so scrolling works as usual and nothing visibly changes. Pages with the AI pane stay as
 * they are, because the menu takes the pane's place.
 */
export function usePushedPage(scene: RefObject<HTMLElement>, open: boolean, path: string) {
  const shown = useRef({ path, pushed: false, resting: false });
  const motion = useRef<Animation | null>(null);

  useLayoutEffect(() => {
    const page = scene.current;
    const state = shown.current;
    if (!page) return;
    const wide = () => window.innerWidth >= 768;
    const push = open && wide() && !page.querySelector(".home-pane");
    const arrived = state.path !== path;
    state.path = path;

    const clear = () => {
      motion.current?.cancel();
      motion.current = null;
      page.style.transform = page.style.transformOrigin = page.style.marginBottom = "";
      state.pushed = state.resting = false;
    };
    const fit = () => { page.style.marginBottom = `${-MENU * page.offsetHeight}px`; };
    const rest = (scroll: number) => {
      motion.current?.cancel();
      motion.current = null;
      page.style.transformOrigin = "0 0";
      page.style.transform = REST;
      fit();
      window.scrollTo({ top: scroll, behavior: "instant" });
      state.pushed = state.resting = true;
    };
    // The same place in the page, at the other size: the top stays the top and the end stays the end.
    const small = (scroll: number) => { const tall = max(page.offsetHeight); return tall ? scroll / tall * max(page.offsetHeight * SCALE) : 0; };
    const large = (scroll: number) => { const tall = max(page.offsetHeight * SCALE); return tall ? scroll / tall * max(page.offsetHeight) : 0; };

    if (arrived) {
      clear();
      if (push) rest(small(window.scrollY));
    } else if (push && !state.pushed) {
      const from = motion.current ? getComputedStyle(page).transform : "translate(0%, 0px) scale(1)";
      const scroll = window.scrollY;
      const shift = scroll - small(scroll);
      state.pushed = true;
      if (motionReduced() || !page.animate) rest(small(scroll));
      else {
        motion.current?.cancel();
        page.style.transformOrigin = "0 0";
        const run = motion.current = page.animate([{ transform: from }, { transform: `translate(${MENU * 100}%, ${shift}px) scale(${SCALE})` }], TIMING);
        run.onfinish = () => rest(window.scrollY - shift);
      }
    } else if (!push && state.pushed) {
      let from = getComputedStyle(page).transform;
      if (state.resting) {
        const now = window.scrollY;
        const scroll = large(now);
        page.style.marginBottom = page.style.transform = "";
        window.scrollTo({ top: scroll, behavior: "instant" });
        from = `translate(${MENU * 100}%, ${scroll - now}px) scale(${SCALE})`;
      }
      state.pushed = state.resting = false;
      motion.current?.cancel();
      motion.current = null;
      if (motionReduced() || !page.animate || !wide()) clear();
      else {
        const run = motion.current = page.animate([{ transform: from }, { transform: "translate(0%, 0px) scale(1)" }], TIMING);
        run.onfinish = clear;
      }
    }
    if (!push) return;
    const observer = new ResizeObserver(() => { if (state.resting) fit(); });
    observer.observe(page);
    const resize = () => { if (!wide()) clear(); };
    window.addEventListener("resize", resize);
    return () => { observer.disconnect(); window.removeEventListener("resize", resize); };
  }, [scene, open, path]);
}
