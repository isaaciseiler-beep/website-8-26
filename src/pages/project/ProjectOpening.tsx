import { type RefObject, useLayoutEffect } from "react";
import { motionReduced } from "@/hooks/useMotionPreference";
import { projectItems } from "@/lib/siteContent";
import { ProjectPicture } from "./ProjectPicture";

/** What each opening screen says, in the words of the page's link preview (scripts/make-share-cards.mjs), and the point of its picture that stays in view. */
const OPENINGS: Record<string, { title: string; focus: string }> = {
  "openai-product-testing-and-feedback": { title: "ChatGPT Lab", focus: "22% 50%" },
  "congressional-office-setup-100-day-report": { title: "First 100 Days in Congress", focus: "50% 50%" },
  "artificial-intelligence-in-state-government-index": { title: "State Government AI Index", focus: "35% 50%" },
  "senior-thesis-local-journalism": { title: "AI and Local News in Australia", focus: "60% 50%" },
  "fulbright-focus-group-sponsored-by-openai": { title: "Fulbright Taiwan ChatGPT Lab", focus: "50% 50%" },
  "boehringer-cares-foundation-rebrand-strategy-shift": { title: "Boehringer Cares Foundation Rebrand", focus: "42% 50%" },
};

/** The project's short title. Its long one stays on the lists of projects. */
export const openingTitle = (id: string) => OPENINGS[id]?.title ?? projectItems.find(project => project.id === id)?.title ?? "";

/** The project's picture, in a frame that CSS alone sizes, so the page before it can show the same one. */
export function OpeningPicture({ id, src, alt, arrives = "first" }: { id: string; src: string; alt: string; arrives?: "first" | "later" | "already" }) {
  return <ProjectPicture src={src} alt={alt} eager={arrives !== "later"} atOnce={arrives === "already"} focus={OPENINGS[id]?.focus} />;
}

/** Scrolled this far down, the title gives way to the chat box. It comes back this near the top. The gap keeps a small wobble from playing both. */
const LEAVES = 60;
const RETURNS = 20;
/** As long as the page switch (page-change.css). */
export const SWAP_MS = 320;

/** Swaps the title for the chat box, and back. Scrolling only sets it off; it plays by itself, as the same downward wipe as a change of page.
 * `data-at-start` is on while the title has the spot, and `data-swapping` while the wipe plays. */
export function useOpening(page: RefObject<HTMLElement>, inPlace = false) {
  useLayoutEffect(() => {
    const element = page.current;
    if (!element) return;
    if (inPlace) window.scrollTo({ top: 0, behavior: "instant" });
    let atStart = scrollY < LEAVES;
    let swapping = 0;
    const from = performance.now();
    element.toggleAttribute("data-at-start", atStart);
    const read = () => {
      const wanted = scrollY < (atStart ? LEAVES : RETURNS);
      // A wipe always finishes. If the page has gone back meanwhile, the other one follows it.
      if (swapping || wanted === atStart) return;
      atStart = wanted;
      element.toggleAttribute("data-at-start", atStart);
      // A page that arrives already scrolled down is simply there.
      if (motionReduced() || performance.now() - from < SWAP_MS || document.documentElement.hasAttribute("data-page-change")) return;
      element.setAttribute("data-swapping", "");
      swapping = window.setTimeout(() => { swapping = 0; element.removeAttribute("data-swapping"); read(); }, SWAP_MS);
    };
    addEventListener("scroll", read, { passive: true });
    return () => { clearTimeout(swapping); element.removeAttribute("data-swapping"); removeEventListener("scroll", read); };
  }, [page, inPlace]);
}
