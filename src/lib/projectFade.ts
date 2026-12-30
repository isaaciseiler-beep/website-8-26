/** The one way anything changes places: what is there fades away, and then the new fades in. Nothing moves, grows or overlaps.
 * Every change of page, the regions on Photos and a page making room for the menu all use it. */
const OUT_MS = 160;
const IN_MS = 320;
const IN_EASE = "cubic-bezier(.3, 0, .3, 1)";
/** Everything but the chat box, which is in the same place on most pages and so never blinks. */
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

/** The pages with no chat box. Between one of them and the rest, the box fades too. */
const hasPane = (path: string) => !/^\/(photos|writing)\/?$/.test(path);
export const paneChanges = (from: string, to: string) => hasPane(from) !== hasPane(to);
/** Where nothing shows beside the page, the menu has to be gone before it arrives. */
export const coversMenu = (path: string) => /^\/photos\/?$/.test(path);

/** The résumé waits underneath the homepage. While it is covered it must not show through the page fading above it. */
const covered = (element: Element) => element.matches(".home-end") && (element.previousElementSibling?.getBoundingClientRect().bottom ?? 0) >= innerHeight;

function fade(scene: HTMLElement, pane: boolean, [from, to]: [number, number], duration: number, easing: string) {
  const parts = [...scene.querySelectorAll<HTMLElement>(pane ? `${CONTENT}, .home-pane` : CONTENT)];
  const running = parts.filter(element => element.animate && !parts.some(other => other !== element && other.contains(element)))
    .map(element => element.animate(covered(element) ? [{ opacity: 0 }, { opacity: 0 }] : [{ opacity: from }, { opacity: to }], { duration, easing, fill: to ? "none" : "forwards" }));
  return () => running.forEach(animation => animation.cancel());
}

export const fadeAway = (scene: HTMLElement, pane: boolean) => ({ undo: fade(scene, pane, [1, 0], OUT_MS, "ease-in"), done: wait(OUT_MS) });
export const fadeIn = (scene: HTMLElement, pane: boolean) => fade(scene, pane, [0, 1], IN_MS, IN_EASE);
