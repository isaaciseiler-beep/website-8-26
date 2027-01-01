import { type RefObject, useLayoutEffect } from "react";
import { motionReduced } from "@/hooks/useMotionPreference";

/** Each paragraph, heading, picture or chart under the opening. */
const BLOCKS = ".project-page > .project-text > *, .project-section > :not(.project-text, .sr-only), .project-section > .project-text > *, .project-next";

/** Fades each part of the story in, once, as it is scrolled to. Only what is below the window is ever hidden, so without scripts or with motion off it is all simply there. */
export default function useFadeIn(page: RefObject<HTMLElement>) {
  useLayoutEffect(() => {
    if (!page.current || motionReduced() || !("IntersectionObserver" in window)) return;
    const below = [...page.current.querySelectorAll<HTMLElement>(BLOCKS)].filter(block => block.getBoundingClientRect().top >= innerHeight);
    const show = (block: HTMLElement) => { block.dataset.fade = "in"; };
    const observer = new IntersectionObserver(entries => entries.forEach(({ isIntersecting, target }) => {
      if (!isIntersecting) return;
      show(target as HTMLElement);
      observer.unobserve(target);
    }), { rootMargin: "0px 0px -40px" });
    below.forEach(block => { block.dataset.fade = "out"; observer.observe(block); });
    return () => { observer.disconnect(); below.forEach(show); };
  }, [page]);
}
