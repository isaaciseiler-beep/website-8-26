import { phoneLayout } from "@/hooks/usePhoneLayout";
import { motionReduced } from "@/hooks/useMotionPreference";
import { sweptBack } from "@/lib/edgeSwipe";

/** The one way anything changes places: a soft wipe. The new page is uncovered from the top along an edge as tall as the window, or from
 * the bottom going back, a little out of focus where the two meet. The screen is never blank, and nothing on a page moves or grows. Every change of page and the regions on Photos use it.
 * The look is in page-change.css. */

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

/** The browser gives every click during a wipe to the page as a whole, so this passes it on to what is under it, once the wipe has hurried to its end.
 * Where the old page still shows, what was meant is already gone. */
const HELD = ".site-header-xray, .ask-box, .photo-location-ticker";
const root = () => document.documentElement;
let pressed: { x: number; y: number; time: number; shown: boolean } | null = null;
let lastTap = { x: 0, y: 0, time: -Infinity };
/** Whether the new page is the one that shows at this height. */
function uncovered(y: number) {
  const wipe = document.getAnimations().find(({ effect }) => (effect as KeyframeEffect | null)?.pseudoElement === "::view-transition-image-pair(page-new)");
  const edge = 2 * (wipe?.effect?.getComputedTiming().progress ?? 1) - .5;
  const down = y / window.innerHeight;
  return root().hasAttribute("data-page-back") ? 1 - down < edge : down < edge;
}
function press(event: PointerEvent) {
  const { clientX: x, clientY: y, timeStamp: time } = event;
  // The second half of a double click was never meant for the next page.
  const twice = time - lastTap.time < 400 && Math.hypot(x - lastTap.x, y - lastTap.y) < 6;
  lastTap = { x, y, time };
  pressed = null;
  if (!running || event.button || !event.isPrimary || twice || event.target !== root()) return;
  pressed = { x, y, time, shown: uncovered(y) };
  void hurry();
}
async function release(event: PointerEvent) {
  const from = pressed;
  pressed = null;
  if (!from || Math.hypot(event.clientX - from.x, event.clientY - from.y) > 10) return;
  const { ctrlKey, metaKey, shiftKey, altKey } = event;
  while (running) await hurry();
  const under = document.elementFromPoint(from.x, from.y);
  if (!under || !from.shown && !under.closest(HELD)) return;
  under.closest<HTMLElement>("input, textarea")?.focus();
  under.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, composed: true, view: window, detail: 1, clientX: from.x, clientY: from.y, ctrlKey, metaKey, shiftKey, altKey }));
}
if (typeof window !== "undefined") {
  window.addEventListener("pointerdown", press, true);
  window.addEventListener("pointerup", event => { void release(event); }, true);
  window.addEventListener("pointercancel", () => { pressed = null; }, true);
}

/** `update` puts the new page in place. The browser holds the old picture until it is done. `wanted` is asked again once it is this one's turn. */
export async function blend(update: () => void | Promise<void>, { back = false, samePage = false, wanted = () => true }: { back?: boolean; samePage?: boolean; wanted?: () => boolean } = {}) {
  while (running) await hurry();
  if (!wanted()) return;
  root().dataset.pageChange = "old";
  root().toggleAttribute("data-page-back", back);
  root().toggleAttribute("data-same-page", samePage);
  // The menu goes with the old page, in the same motion.
  root().toggleAttribute("data-from-menu", document.body.hasAttribute("data-site-sidebar-open"));
  // Something for the blur to belong to (page-change.css).
  const edge = document.createElement("div");
  edge.className = "page-edge";
  document.body.append(edge);
  const mine = running = document.startViewTransition(() => {
    // The two pages go by different names, so the browser gives each a layer of its own.
    root().dataset.pageChange = "new";
    return update();
  });
  // Skipped, for example because the window was resized. The page has still changed.
  mine.ready.catch(() => {});
  const over = () => {
    edge.remove();
    if (running !== mine) return;
    running = null;
    for (const name of ["data-page-change", "data-page-back", "data-same-page", "data-from-menu"]) root().removeAttribute(name);
  };
  mine.finished.then(over, over);
  await mine.updateCallbackDone;
}
