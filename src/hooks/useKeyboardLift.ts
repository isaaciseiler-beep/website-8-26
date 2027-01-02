import { type RefObject, useEffect } from "react";
import { phoneLayout } from "@/hooks/usePhoneLayout";
import { sweptBack } from "@/lib/edgeSwipe";

/** The keyboard is all the way down by then, and nothing scrolls the page on its account any more. */
const LOWERED_MS = 700;
/** Held longer than this, a finger wants the menu to paste, and not the field. */
const TAP_MS = 400;

/** A phone draws its keyboard over the page. This tells the pane around `field` how much of its foot is covered, and how much height is left. */
export function useKeyboardLift(field: RefObject<HTMLElement>) {
  useEffect(() => {
    const view = window.visualViewport;
    const input = field.current;
    const pane = input?.closest<HTMLElement>(".home-pane-inner");
    if (!view || !input || !pane) return;
    /** Where the pane's foot is with no keyboard. It is measured, because Safari's own bars come and go and no height it reports always has them right. */
    const foot = () => {
      const { translate = "" } = getComputedStyle(pane);
      return pane.getBoundingClientRect().bottom - (parseFloat(translate.split(" ")[1]) || 0);
    };
    const follow = () => {
      // Zooming in also shrinks the view, and is not a keyboard.
      const typing = pane.contains(document.activeElement) && document.activeElement!.matches("input, textarea") && Math.abs(view.scale - 1) < .02;
      const covered = typing ? Math.max(0, Math.round(foot() - view.height - view.offsetTop)) : 0;
      const open = typing && foot() - view.height > 120;
      const slid = Math.max(0, Math.round(view.offsetTop));
      pane.toggleAttribute("data-keyboard", open);
      // The logo stands outside the pane, and has to come along.
      if (open && slid && phoneLayout()) document.documentElement.style.setProperty("--view-slid", `${slid}px`);
      else document.documentElement.style.removeProperty("--view-slid");
      if (open) {
        pane.style.setProperty("--keyboard", `${covered}px`);
        // The phone may also slide the whole page up to show the field. The chat still starts at the top of what is seen.
        pane.style.setProperty("--slid", `${slid}px`);
      } else {
        pane.style.removeProperty("--keyboard");
        pane.style.removeProperty("--slid");
      }
    };
    // Safari scrolls the page behind to show a field, and never scrolls it back. So the page keeps its place for as long as the keyboard is on the move.
    let place: number | null = null;
    let page = "";
    let lowered = 0;
    const hold = () => {
      // Another page starts at its own place.
      if (window.location.pathname !== page) release();
      else if (place !== null && Math.abs(window.scrollY - place) > 1) window.scrollTo({ top: place, behavior: "instant" });
    };
    const release = () => {
      window.clearTimeout(lowered);
      place = null;
      window.removeEventListener("scroll", hold, true);
    };
    const focused = () => {
      window.clearTimeout(lowered);
      if (place === null && phoneLayout()) {
        place = window.scrollY;
        page = window.location.pathname;
        window.addEventListener("scroll", hold, true);
      }
      follow();
    };
    // The next field has the focus only once this event is over.
    const blurred = () => { window.setTimeout(follow); window.clearTimeout(lowered); lowered = window.setTimeout(release, LOWERED_MS); };
    /** Whoever starts scrolling the page by hand has it back at once. */
    const taken = () => { if (place !== null && !pane.contains(document.activeElement)) release(); };

    // After a swipe back the keyboard is gone already, so the box is down at once and doesn't travel there.
    const returned = (event: PopStateEvent) => {
      if (!phoneLayout() || !sweptBack(event)) return;
      const active = document.activeElement;
      if (active instanceof HTMLElement && pane.contains(active)) active.blur();
      pane.style.transition = "none";
      follow();
      void pane.offsetHeight;
      requestAnimationFrame(() => { pane.style.transition = ""; });
    };
    window.addEventListener("popstate", returned);
    // Its bars may still be moving when the keyboard has stopped.
    window.addEventListener("resize", follow);

    // Better still, it never scrolls at all: for the moment the field gets the focus it stands high on the screen, where no keyboard would cover it.
    let tap: { x: number; y: number; time: number } | null = null;
    const pressed = (event: TouchEvent) => { const { clientX: x, clientY: y } = event.touches[0]; tap = event.touches.length === 1 ? { x, y, time: event.timeStamp } : null; };
    const tapped = (event: TouchEvent) => {
      const from = tap, { clientX, clientY } = event.changedTouches[0];
      tap = null;
      if (!from || !event.cancelable || !phoneLayout() || document.activeElement === input) return;
      if (event.timeStamp - from.time > TAP_MS || Math.hypot(clientX - from.x, clientY - from.y) > 10) return;
      event.preventDefault();
      const { transform, opacity } = input.style;
      input.style.transform = `translateY(${Math.round(view.offsetTop + 80 - input.getBoundingClientRect().top)}px)`;
      input.style.opacity = "0";
      input.focus({ preventScroll: true });
      requestAnimationFrame(() => { input.style.transform = transform; input.style.opacity = opacity; });
    };
    input.addEventListener("touchstart", pressed, { passive: true });
    input.addEventListener("touchend", tapped, { passive: false });
    window.addEventListener("touchstart", taken, { passive: true, capture: true });
    view.addEventListener("resize", follow);
    view.addEventListener("scroll", follow);
    pane.addEventListener("focusin", focused);
    pane.addEventListener("focusout", blurred);
    return () => {
      view.removeEventListener("resize", follow);
      view.removeEventListener("scroll", follow);
      pane.removeEventListener("focusin", focused);
      pane.removeEventListener("focusout", blurred);
      window.removeEventListener("popstate", returned);
      window.removeEventListener("resize", follow);
      input.removeEventListener("touchstart", pressed);
      input.removeEventListener("touchend", tapped);
      window.removeEventListener("touchstart", taken, true);
      release();
      document.documentElement.style.removeProperty("--view-slid");
    };
  }, [field]);
}
