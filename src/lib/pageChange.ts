import { phoneLayout } from "@/hooks/usePhoneLayout";
import { motionReduced } from "@/hooks/useMotionPreference";
import { sweptBack } from "@/lib/edgeSwipe";

/** The one way anything changes places: a soft wipe. The new page is uncovered from the top along an edge taller than the window, or from
 * the bottom going back, quick enough to read as a fade with a direction. The screen is never blank, and nothing on a page moves or grows. Every change of page and the regions on Photos use it.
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

/** The browser gives most clicks during a wipe to the page as a whole, so this passes them on to what is under them, once the wipe has hurried
 * to its end. A press just before the wipe shows can go either way, and some browsers still send their own click, so each press counts once.
 * Where the old page still shows, what was meant is already gone. */
const HELD = ".site-header-xray, .ask-box, .photo-location-ticker";
/** How long the browser's own click can take to follow a press that has ended. */
const OWN_CLICK_MS = 40;
/** Longer than this is a long press, not a click. */
const TAP_MS = 500;
const root = () => document.documentElement;
type Press = { x: number; y: number; time: number; wipes: number; shown: boolean; own?: boolean; passed?: boolean };
let pressed: Press | null = null;
/** How many wipes there have been. A press can come just before one, while its page is still loading, and end during it. */
let wipes = 0;
let lastTap = { x: 0, y: 0, time: -Infinity };
/** Whether the new page is the one that shows at this height. Before the wipe starts, it shows nowhere. */
function uncovered(y: number) {
  const wipe = document.getAnimations().find(({ effect }) => (effect as KeyframeEffect | null)?.pseudoElement === "::view-transition-image-pair(page-new)");
  const edge = 3 * (wipe?.effect?.getComputedTiming().progress ?? 0) - 1.26;
  const down = y / window.innerHeight;
  return root().hasAttribute("data-page-back") ? 1 - down < edge : down < edge;
}
function press(event: PointerEvent) {
  const { clientX: x, clientY: y, timeStamp: time } = event;
  // The second half of a double click was never meant for the next page.
  const twice = time - lastTap.time < 400 && Math.hypot(x - lastTap.x, y - lastTap.y) < 6;
  lastTap = { x, y, time };
  pressed = null;
  if (event.button || !event.isPrimary || twice) return;
  pressed = { x, y, time, wipes: running ? wipes - 1 : wipes, shown: running !== null && uncovered(y) };
  void hurry();
}
async function release(event: PointerEvent) {
  const from = pressed;
  if (!from) return;
  if (event.timeStamp - from.time > TAP_MS || Math.hypot(event.clientX - from.x, event.clientY - from.y) > 10) { pressed = null; return; }
  const { ctrlKey, metaKey, shiftKey, altKey } = event;
  const own = new Promise(resolve => window.setTimeout(resolve, OWN_CLICK_MS));
  while (running) await hurry();
  await own;
  // With no wipe in the way, the browser's own click is all there is.
  if (from.own || from.wipes === wipes) return;
  while (running) await hurry();
  const under = document.elementFromPoint(from.x, from.y);
  if (!under || !from.shown && !under.closest(HELD)) return;
  from.passed = true;
  under.closest<HTMLElement>("input, textarea")?.focus();
  under.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, composed: true, view: window, detail: 1, clientX: from.x, clientY: from.y, ctrlKey, metaKey, shiftKey, altKey }));
}
/** The browser's own click. If it found its target, nothing is passed on, and if it comes too late, it is dropped. A click from the keyboard has no `detail`. */
function click(event: MouseEvent) {
  if (!pressed || !event.isTrusted || !event.detail || event.target === root()) return;
  if (pressed.passed) { event.preventDefault(); event.stopImmediatePropagation(); }
  pressed.own = true;
}
if (typeof window !== "undefined") {
  window.addEventListener("pointerdown", press, true);
  window.addEventListener("pointerup", event => { void release(event); }, true);
  window.addEventListener("pointercancel", () => { pressed = null; }, true);
  window.addEventListener("click", click, true);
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
  // Something for the veil to belong to (page-change.css).
  const edge = document.createElement("div");
  edge.className = "page-edge";
  document.body.append(edge);
  wipes++;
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
