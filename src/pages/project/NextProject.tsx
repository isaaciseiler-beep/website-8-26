import { type MouseEvent, useEffect, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Arrows } from "@/components/ArrowButton";
import { motionReduced } from "@/hooks/useMotionPreference";
import { warmRoute } from "@/lib/routePreload";
import { OpeningPicture, openingTitle, SWAP_MS } from "./ProjectOpening";

const GLIDE = { duration: 680, easing: "cubic-bezier(.3, .2, .1, 1)", fill: "forwards" } as const;
/** The chat box starts to give way once the page is moving. */
const SWAP_AFTER = 160;
const top = (part: Element) => part.getBoundingClientRect().top;

/**
 * The way on: the next project's title over its own opening, whose picture runs off the foot of the window.
 * Pressed, the page glides up until that picture stands where it does on the next page. The chat box gives
 * way to its title, with the swap every project has, and the two pages trade with no wipe. The picture never changes size.
 * With less motion, an open menu or a new tab, it is an ordinary link.
 */
export default function NextProject({ id, image, onLeave }: { id: string; image: string; onLeave: () => void }) {
  const title = openingTitle(id);
  const last = title.lastIndexOf(" ") + 1;
  const to = `/projects/${id}`;
  const navigate = useNavigate();
  const opening = useRef<HTMLDivElement>(null);
  const going = useRef(false);
  const gone = useRef(false);
  useEffect(() => { gone.current = false; return () => { gone.current = true; }; }, []);

  const glide = async (event: MouseEvent<HTMLAnchorElement>) => {
    if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (going.current) { event.preventDefault(); return; }
    const link = event.currentTarget;
    const page = link.closest("main");
    const project = page?.closest(".project");
    const first = page?.querySelector(":scope > .project-opening");
    const heading = page?.querySelector<HTMLElement>(":scope > .project-title");
    if (!page || !project || !first || !heading || !link.animate || motionReduced() || document.body.hasAttribute("data-site-sidebar-open")) return;
    event.preventDefault();
    going.current = true;
    const from = window.location.href;

    // Stays as far up as the pointer had brought it, so only the page itself moves from here.
    link.style.setProperty("--rise", `${-parseFloat(getComputedStyle(opening.current!).translate.split(" ")[1] ?? "0")}px`);
    // The page grows by the rest of the picture, and the browser would scroll to make up for it.
    const root = document.documentElement;
    root.style.overflowAnchor = "none";
    link.dataset.going = "";
    const way = top(opening.current!) - (top(first) + window.scrollY);
    const fade = (part: Element | null | undefined, to: number, duration: number, delay = 0) => part?.animate([{ opacity: getComputedStyle(part).opacity }, { opacity: to }], { duration, delay, easing: "ease-out", fill: "both" });
    const slide = (part: Element) => part.animate([{ translate: "0px 0px" }, { translate: `0px ${-way}px` }], GLIDE);
    const move = slide(link);
    for (const part of page.children) if (part !== link && part !== heading) { slide(part); fade(part, 0, 300); }
    fade(link.querySelector(".project-next-title"), 0, 220);
    // The title holds still in the window. At the very end of a phone's page it has been pushed up a little.
    heading.style.translate = `0 ${parseFloat(getComputedStyle(heading).top) - top(heading)}px`;
    onLeave();
    const swap = window.setTimeout(() => { project.toggleAttribute("data-at-start", true); project.setAttribute("data-swapping", ""); }, SWAP_AFTER);
    const swapped = window.setTimeout(() => project.removeAttribute("data-swapping"), SWAP_AFTER + SWAP_MS);

    const still = (scroll: Event) => scroll.preventDefault();
    const scrolls = ["wheel", "touchmove"];
    scrolls.forEach(name => window.addEventListener(name, still, { passive: false }));
    await Promise.all([warmRoute(to), move.finished.catch(() => {})]);
    scrolls.forEach(name => window.removeEventListener(name, still));
    root.style.removeProperty("overflow-anchor");
    window.clearTimeout(swap);
    window.clearTimeout(swapped);
    // Something else was chosen on the way.
    if (!gone.current && window.location.href === from) navigate(to, { state: { inPlace: true } });
  };

  return (
    <Link className="project-next" to={to} aria-label={`Next project: ${title}`} onClick={event => { void glide(event); }}>
      <div className="project-next-title"><small>Next</small>{title.slice(0, last)}<span>{title.slice(last)}<Arrows /></span></div>
      <div ref={opening} className="project-opening">
        <div className="project-title-room" aria-hidden="true">{title}</div>
        <div className="project-opening-picture"><OpeningPicture id={id} src={image} alt="" arrives="later" /></div>
      </div>
    </Link>
  );
}
