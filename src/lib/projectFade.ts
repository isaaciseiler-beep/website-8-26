/** The one way pictures change places: what is there fades away, and then the new fades in. Nothing moves and nothing overlaps.
 * Projects, albums and the regions on Photos all use it. */
const OUT_MS = 160;
const IN_MS = 320;
const IN_EASE = "cubic-bezier(.3, 0, .3, 1)";
const PROJECT = /^\/projects\/[^/]+$/;
/** Everything but the chat box, which is in the same place on both pages and so never blinks. */
const CONTENT = ".home-body, .home-end, main:not(.home-page), .project-side, .project-bar";

const wait = (ms: number) => new Promise<void>(resolve => window.setTimeout(resolve, ms));

/** Fades one part of a page away, from however visible it is now. Resolves once it is gone. */
export function fadeOut(element: HTMLElement) {
  const from = getComputedStyle(element).opacity;
  element.getAnimations().forEach(animation => animation.cancel());
  const animation = element.animate([{ opacity: from }, { opacity: 0 }], { duration: OUT_MS, easing: "ease-in", fill: "forwards" });
  /** Brings in whatever has taken its place. */
  const back = () => { animation.cancel(); element.animate([{ opacity: 0 }, { opacity: 1 }], { duration: IN_MS, easing: IN_EASE }); };
  return { back, done: wait(OUT_MS) };
}

export const touchesProject = (from: string, to: string) => PROJECT.test(from) || PROJECT.test(to);

/** The résumé waits underneath the homepage. While it is covered it must not show through the page fading above it. */
const covered = (element: Element) => element.matches(".home-end") && (element.previousElementSibling?.getBoundingClientRect().bottom ?? 0) >= innerHeight;

function fade(scene: HTMLElement, [from, to]: [number, number], duration: number, easing: string) {
  const running = [...scene.querySelectorAll<HTMLElement>(CONTENT)].filter(element => element.animate)
    .map(element => element.animate(covered(element) ? [{ opacity: 0 }, { opacity: 0 }] : [{ opacity: from }, { opacity: to }], { duration, easing, fill: to ? "none" : "forwards" }));
  return () => running.forEach(animation => animation.cancel());
}

export const fadeAway = (scene: HTMLElement) => ({ undo: fade(scene, [1, 0], OUT_MS, "ease-in"), done: wait(OUT_MS) });
export const fadeIn = (scene: HTMLElement) => fade(scene, [0, 1], IN_MS, IN_EASE);
