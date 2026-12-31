import { phoneLayout } from "@/hooks/usePhoneLayout";
import { motionReduced } from "@/hooks/useMotionPreference";
import { sweptBack } from "@/lib/edgeSwipe";

/** The one way anything changes places: the new page comes into focus through the old one as that softens and goes. The two overlap
 * the whole time, so the screen is never blank, and nothing moves or grows. Every change of page and the regions on Photos use it.
 * The look is in page-change.css. */

/** Ways to try it, at ?move=wipe and ?move=fade. The visit remembers. */
const LOOKS = ["blur", "wipe", "fade"];
const lookNow = () => {
  const asked = new URLSearchParams(window.location.search).get("move");
  try {
    if (asked && LOOKS.includes(asked)) sessionStorage.setItem("page-move", asked);
    return sessionStorage.getItem("page-move") ?? LOOKS[0];
  } catch { return asked && LOOKS.includes(asked) ? asked : LOOKS[0]; }
};
if (typeof window !== "undefined") lookNow();

let swept = false;
if (typeof window !== "undefined") window.addEventListener("popstate", event => { swept = sweptBack(event); }, true);

/** False where the browser can't, where less motion is wanted, and where the change can't be seen: under the open chat on a phone, or after the phone's own Back swipe. */
export function canBlend(back = false) {
  return typeof document.startViewTransition === "function" && !motionReduced() && document.visibilityState !== "hidden"
    && !(back && swept) && !(phoneLayout() && document.querySelector(".ask-sheet:not([inert])"));
}

let running: ReturnType<Document["startViewTransition"]> | null = null;

/** One still on its way is hurried to its end first, so a quick second click never cuts. */
async function hurry() {
  if (!running) return;
  for (const animation of document.getAnimations()) {
    if ((animation.effect as KeyframeEffect | null)?.pseudoElement?.startsWith("::view-transition")) animation.updatePlaybackRate(4);
  }
  await running.finished.catch(() => {});
}

/** `update` puts the new page in place. The browser holds the old picture until it is done. `wanted` is asked again once it is this one's turn. */
export async function blend(update: () => void | Promise<void>, { back = false, wanted = () => true }: { back?: boolean; wanted?: () => boolean } = {}) {
  while (running) await hurry();
  if (!wanted()) return;
  const root = document.documentElement;
  root.dataset.pageChange = lookNow();
  root.toggleAttribute("data-page-back", back);
  // The menu goes with the old page, in the same motion.
  root.toggleAttribute("data-from-menu", document.body.hasAttribute("data-site-sidebar-open"));
  const mine = running = document.startViewTransition(update);
  // Skipped, for example because the window was resized. The page has still changed.
  mine.ready.catch(() => {});
  const over = () => {
    if (running !== mine) return;
    running = null;
    for (const name of ["data-page-change", "data-page-back", "data-from-menu"]) root.removeAttribute(name);
  };
  mine.finished.then(over, over);
  await mine.updateCallbackDone;
}
