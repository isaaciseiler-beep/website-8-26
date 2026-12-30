/** Going into a project, or out of one, the old page fades away and then the new one fades in. Nothing moves. */
const OUT_MS = 160;
const IN_MS = 320;
const PROJECT = /^\/projects\/[^/]+$/;
/** Everything but the chat box, which is in the same place on both pages and so never blinks. */
const CONTENT = ".home-body, .home-end, main:not(.home-page), .project-side, .project-bar";

export const touchesProject = (from: string, to: string) => PROJECT.test(from) || PROJECT.test(to);

/** The résumé waits underneath the homepage. While it is covered it must not show through the page fading above it. */
const covered = (element: Element) => element.matches(".home-end") && (element.previousElementSibling?.getBoundingClientRect().bottom ?? 0) >= innerHeight;

function fade(scene: HTMLElement, [from, to]: [number, number], duration: number, easing: string) {
  const running = [...scene.querySelectorAll<HTMLElement>(CONTENT)].filter(element => element.animate)
    .map(element => element.animate(covered(element) ? [{ opacity: 0 }, { opacity: 0 }] : [{ opacity: from }, { opacity: to }], { duration, easing, fill: to ? "none" : "forwards" }));
  return () => running.forEach(animation => animation.cancel());
}

export const fadeAway = (scene: HTMLElement) => ({ undo: fade(scene, [1, 0], OUT_MS, "ease-in"), done: new Promise<void>(resolve => window.setTimeout(resolve, OUT_MS)) });
export const fadeIn = (scene: HTMLElement) => fade(scene, [0, 1], IN_MS, "cubic-bezier(.3, 0, .3, 1)");
