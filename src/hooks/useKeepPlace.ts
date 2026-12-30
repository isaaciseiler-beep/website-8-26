import { useEffect } from "react";

/** Where on the screen the eye is taken to be, down from the top. */
const EYE = 0.35;

/**
 * Opening or closing a folding phone, or turning any phone, changes the width and so the height of everything above.
 * This remembers what was being read and puts it back at the same height on the screen, in the same frame.
 */
export function useKeepPlace() {
  useEffect(() => {
    let width = window.innerWidth;
    let mark: { element: Element; along: number } | null = null;
    let end = false;
    let timer = 0;
    const note = () => {
      timer = 0;
      if (window.innerWidth !== width) return;
      mark = null;
      const left = document.documentElement.scrollHeight - window.innerHeight - window.scrollY;
      end = window.scrollY > 0 && left < 4;
      if (window.scrollY < 4 || end) return;
      const eye = window.innerHeight * EYE;
      // The chat, the menu and the bars float over the page, so look past them for the page's own content.
      const element = [.75, .5, .25].flatMap(across => document.elementsFromPoint(window.innerWidth * across, eye))
        .find(each => each.closest("main") && !each.closest(".home-pane, .project-bar, .photo-track") && each.clientHeight > 0 && each.clientHeight < window.innerHeight * 2);
      if (!element) return;
      const { top, height } = element.getBoundingClientRect();
      mark = { element, along: height ? (eye - top) / height : 0 };
    };
    const later = () => { window.clearTimeout(timer); timer = window.setTimeout(note, 120); };
    const resized = () => {
      if (window.innerWidth === width) return;
      width = window.innerWidth;
      window.clearTimeout(timer);
      if (end) window.scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" });
      else if (mark?.element.isConnected) {
        const { top, height } = mark.element.getBoundingClientRect();
        window.scrollBy({ top: top + height * mark.along - window.innerHeight * EYE, behavior: "instant" });
      }
      later();
    };
    window.addEventListener("scroll", later, { passive: true });
    window.addEventListener("resize", resized);
    return () => { window.clearTimeout(timer); window.removeEventListener("scroll", later); window.removeEventListener("resize", resized); };
  }, []);
}
