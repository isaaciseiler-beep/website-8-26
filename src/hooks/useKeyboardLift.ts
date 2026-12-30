import { type RefObject, useEffect } from "react";

/** A phone draws its keyboard over the page. This tells the pane around `field` how much of its foot is covered, and how much height is left. */
export function useKeyboardLift(field: RefObject<HTMLElement>) {
  useEffect(() => {
    const view = window.visualViewport;
    const input = field.current;
    const pane = input?.closest<HTMLElement>(".home-pane-inner");
    if (!view || !input || !pane) return;
    const follow = () => {
      // Zooming in also shrinks the view, and is not a keyboard.
      const typing = document.activeElement === input && Math.abs(view.scale - 1) < .02;
      const covered = typing ? Math.max(0, Math.round(document.documentElement.clientHeight - view.height - view.offsetTop)) : 0;
      const open = typing && document.documentElement.clientHeight - view.height > 120;
      pane.toggleAttribute("data-keyboard", open);
      if (open) {
        pane.style.setProperty("--keyboard", `${covered}px`);
        pane.style.setProperty("--in-view", `${Math.round(view.height)}px`);
      } else {
        pane.style.removeProperty("--keyboard");
        pane.style.removeProperty("--in-view");
      }
    };
    view.addEventListener("resize", follow);
    view.addEventListener("scroll", follow);
    input.addEventListener("focus", follow);
    input.addEventListener("blur", follow);
    return () => {
      view.removeEventListener("resize", follow);
      view.removeEventListener("scroll", follow);
      input.removeEventListener("focus", follow);
      input.removeEventListener("blur", follow);
    };
  }, [field]);
}
