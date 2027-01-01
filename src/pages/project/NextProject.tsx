import { type MouseEvent, type ReactNode, useEffect, useLayoutEffect, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motionReduced } from "@/hooks/useMotionPreference";
import { warmRoute } from "@/lib/routePreload";

const GLIDE_MS = 640;
const GLIDE = { duration: GLIDE_MS, easing: "cubic-bezier(.3, .2, .1, 1)", fill: "forwards" } as const;
/** The room above the title inside the link, for it to rise into. The same as in project.css. */
const ROOM = 40;
const useIsoEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

/**
 * The next page's own opening, waiting at the foot of this one: its title, and the top of its picture running off the window.
 * Pressed, it glides up until it stands exactly where that page's opening does, its summary comes in between, and the pages trade places.
 * The picture never changes size. Where less motion is wanted, and for a new tab, it is an ordinary link.
 */
export default function NextProject({ id, title, onLeave, children }: { id: string; title: string; onLeave: () => void; children: ReactNode }) {
  const link = useRef<HTMLAnchorElement>(null);
  const navigate = useNavigate();
  const to = `/projects/${id}`;
  const going = useRef(false);
  const gone = useRef(false);

  useIsoEffect(() => {
    const element = link.current!;
    const { opening, name, picture } = parts(element);
    const measure = () => {
      if (going.current) return;
      const gap = parseFloat(getComputedStyle(picture).marginTop) || 0;
      // How far down its page the title starts, and the height of the summary, which stays folded away until then.
      element.style.setProperty("--drop", `${name.offsetTop}px`);
      element.style.setProperty("--tuck", `${picture.offsetTop - name.offsetTop - name.offsetHeight - gap}px`);
      // The picture is always cut by the window, never whole.
      element.style.height = `${ROOM + name.offsetHeight + gap + Math.min(picture.offsetHeight - 24, window.innerHeight * .36)}px`;
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    [opening, name, picture].forEach(part => observer.observe(part));
    return () => observer.disconnect();
  }, []);

  useEffect(() => { gone.current = false; return () => { gone.current = true; }; }, []);

  const glide = async (event: MouseEvent<HTMLAnchorElement>) => {
    const element = event.currentTarget;
    const page = element.closest("main");
    if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (going.current) { event.preventDefault(); return; }
    // An open menu leaves with the page, which is the wipe's work.
    if (!page || !element.animate || motionReduced() || document.body.hasAttribute("data-site-sidebar-open")) return;
    event.preventDefault();
    going.current = true;
    onLeave();
    const from = window.location.href;
    const { opening, summary, picture, arrow } = parts(element);
    const top = (part: Element) => part.getBoundingClientRect().top;
    const way = top(element) + ROOM - (top(page.querySelector(":scope > .project-opening")!) + window.scrollY);
    const still = (press: Event) => press.preventDefault();
    for (const name of ["wheel", "touchmove"]) window.addEventListener(name, still, { passive: false });
    const settle = (part: HTMLElement) => part.animate([{ translate: getComputedStyle(part).translate }, { translate: "0px 0px" }], GLIDE);
    const running = [
      page.animate([{ translate: "0px 0px" }, { translate: `0px ${-way}px` }], GLIDE),
      settle(opening), settle(picture), settle(summary),
      summary.animate([{ opacity: 0 }, { opacity: 1 }], { ...GLIDE, delay: 160, duration: GLIDE_MS - 160, fill: "both" }),
      arrow.animate([{ opacity: 1 }, { opacity: 0 }], { ...GLIDE, duration: 200 }),
      ...[...page.children].filter(part => part !== element).map(part => part.animate([{ opacity: getComputedStyle(part).opacity }, { opacity: 0 }], { ...GLIDE, duration: 300 })),
    ];
    element.dataset.going = "";
    await Promise.all([warmRoute(to), running[0].finished.catch(() => {})]);
    for (const name of ["wheel", "touchmove"]) window.removeEventListener(name, still);
    // Something else was chosen on the way.
    if (gone.current || window.location.href !== from) return;
    navigate(to, { state: { inPlace: true } });
  };

  return <Link ref={link} className="project-next" to={to} aria-label={`Next project: ${title}`} onClick={event => { void glide(event); }}>{children}</Link>;
}

function parts(link: HTMLElement) {
  const find = (selector: string) => link.querySelector<HTMLElement>(selector)!;
  return { opening: find(".project-opening"), name: find(".project-opening-title"), summary: find(".project-summary"), picture: find(".project-opening-picture"), arrow: find(".arrow-button-window") };
}
