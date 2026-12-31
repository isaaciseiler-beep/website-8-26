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
      const typing = pane.contains(document.activeElement) && document.activeElement!.matches("input, textarea") && Math.abs(view.scale - 1) < .02;
      const covered = typing ? Math.max(0, Math.round(document.documentElement.clientHeight - view.height - view.offsetTop)) : 0;
      const open = typing && document.documentElement.clientHeight - view.height > 120;
      pane.toggleAttribute("data-keyboard", open);
      if (open) {
        pane.style.setProperty("--keyboard", `${covered}px`);
        // The phone may also slide the whole page up to show the field. The chat still starts at the top of what is seen.
        pane.style.setProperty("--slid", `${Math.max(0, Math.round(view.offsetTop))}px`);
      } else {
        pane.style.removeProperty("--keyboard");
        pane.style.removeProperty("--slid");
      }
    };
    // The next field has the focus only once this event is over.
    const blurred = () => { window.setTimeout(follow); };
    view.addEventListener("resize", follow);
    view.addEventListener("scroll", follow);
    pane.addEventListener("focusin", follow);
    pane.addEventListener("focusout", blurred);
    return () => {
      view.removeEventListener("resize", follow);
      view.removeEventListener("scroll", follow);
      pane.removeEventListener("focusin", follow);
      pane.removeEventListener("focusout", blurred);
    };
  }, [field]);
}
