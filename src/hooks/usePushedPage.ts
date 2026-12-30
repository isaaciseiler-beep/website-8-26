import { type RefObject, useLayoutEffect, useRef, useState } from "react";
import { motionReduced } from "@/hooks/useMotionPreference";
import { fadeOut } from "@/lib/projectFade";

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
const at = ({ scale, left }: ReturnType<typeof place>) => `translate(${left}px, 0px) scale(${scale})`;
/** How tall the page is at a scale. Its bottom margin stays full size, so it still ends level with the menu bar. */
const tallAt = (page: HTMLElement, scale: number) => page.offsetHeight * scale + EDGE * (1 - scale);
const TIMING = { duration: 420, easing: "cubic-bezier(.2, .78, .22, 1)" };

const max = (height: number) => Math.max(0, height - window.innerHeight);

/**
 * Opening the menu makes room for it, with nothing covered or cut off. The page fades away and comes back at the size
 * that fits, so nobody sees a photo grow or shrink. An album keeps its size and only slides over. Pages with the AI pane
 * stay as they are, because the menu takes the pane's place. A new page always arrives at full size: the menu closes as
 * it does.
 */
export function usePushedPage(scene: RefObject<HTMLElement>, open: boolean, path: string) {
  const shown = useRef({ path, pushed: false, resting: false });
  const motion = useRef<Animation | null>(null);
  /** The fade under way. A newer one, or a new page, makes it stale. */
  const turn = useRef(0);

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
    const fit = () => {
      const spot = place(page);
      page.style.transformOrigin = "0 0";
      page.style.transform = at(spot);
      page.style.marginBottom = `${tallAt(page, spot.scale) - page.offsetHeight}px`;
    };
    // The same place in the page, at the other size: the top stays the top and the end stays the end.
    const settle = (beside: boolean) => {
      if (state.resting === beside) return;
      const full = max(page.offsetHeight), small = max(tallAt(page, place(page).scale));
      const [from, to] = beside ? [full, small] : [small, full];
      const scroll = from ? window.scrollY / from * to : 0;
      if (beside) fit();
      else page.style.transform = page.style.transformOrigin = page.style.marginBottom = "";
      window.scrollTo({ top: scroll, behavior: "instant" });
      state.resting = beside;
    };

    if (arrived) {
      turn.current++;
      stop();
      page.getAnimations?.().forEach(animation => animation.cancel());
      page.style.transform = page.style.transformOrigin = page.style.marginBottom = "";
      state.pushed = state.resting = false;
    } else if (push !== state.pushed) {
      state.pushed = push;
      const ticket = ++turn.current;
      if (motionReduced() || !page.animate || !wide()) { stop(); settle(push); }
      else if (page.querySelector(".album-photo-grid")) {
        const from = getComputedStyle(page).transform;
        stop();
        settle(push);
        motion.current = page.animate([{ transform: from === "none" ? "translate(0px, 0px)" : from }, { transform: push ? at(place(page)) : "translate(0px, 0px)" }], TIMING);
      } else {
        const { back, done } = fadeOut(page);
        void done.then(() => { if (ticket === turn.current) { settle(push); back(); } });
      }
    }
    if (!state.pushed) return;
    const observer = new ResizeObserver(() => { if (state.resting) fit(); });
    observer.observe(page);
    const resize = () => { if (!wide()) { turn.current++; stop(); settle(false); state.pushed = false; } };
    window.addEventListener("resize", resize);
    return () => { observer.disconnect(); window.removeEventListener("resize", resize); };
  }, [scene, open, path, roomy]);
}
