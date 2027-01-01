import { type RefObject, useLayoutEffect } from "react";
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

/** How far down the page the title has given way to the chat box. */
const GIVES_WAY = 320;

/** Keeps `--opened` on the page: 0 on the opening screen, and 1 once the chat box stands where the title was. */
export function useOpening(page: RefObject<HTMLElement>, inPlace = false) {
  useLayoutEffect(() => {
    const element = page.current;
    if (!element) return;
    if (inPlace) window.scrollTo({ top: 0, behavior: "instant" });
    let frame = 0;
    const read = () => {
      frame = 0;
      const opened = Math.max(0, Math.min(1, scrollY / Math.min(GIVES_WAY, innerHeight * .4)));
      element.style.setProperty("--opened", opened.toFixed(3));
      element.toggleAttribute("data-at-start", opened <= .5);
    };
    const schedule = () => { frame ||= requestAnimationFrame(read); };
    read();
    addEventListener("scroll", schedule, { passive: true });
    addEventListener("resize", schedule);
    return () => { cancelAnimationFrame(frame); removeEventListener("scroll", schedule); removeEventListener("resize", schedule); };
  }, [page, inPlace]);
}
