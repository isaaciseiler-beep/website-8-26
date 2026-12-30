import { type RefObject, useEffect } from "react";

/** Moves the logo and an open menu up with the foot of the page, in browsers that can't tie motion to scrolling themselves (home.css does it in the rest). */
export function useLiftedHeader(body: RefObject<HTMLElement>) {
  useEffect(() => {
    if (window.CSS?.supports?.("animation-timeline: view()")) return;
    let last = 0;
    const move = () => {
      const lifted = Math.min(0, Math.round((body.current?.getBoundingClientRect().bottom ?? 0) - window.innerHeight));
      if (lifted === last) return;
      last = lifted;
      const phone = window.innerWidth < 768;
      document.querySelectorAll<HTMLElement>(".site-header-xray, .site-sidebar-panel").forEach(element => {
        const still = phone && (element.matches(".site-sidebar-panel") || document.querySelector(".site-sidebar-panel[data-shown]"));
        element.style.translate = lifted && !still ? `0 ${lifted}px` : "";
      });
    };
    window.addEventListener("scroll", move, { passive: true });
    window.addEventListener("resize", move);
    return () => {
      window.removeEventListener("scroll", move);
      window.removeEventListener("resize", move);
      document.querySelectorAll<HTMLElement>(".site-header-xray, .site-sidebar-panel").forEach(element => { element.style.translate = ""; });
    };
  }, [body]);
}
