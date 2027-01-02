/** A swipe that starts this close to the left edge is the phone's own Back. */
export const EDGE = 32;
const LASTS_MS = 3000;

let touched = 0;
if (typeof window !== "undefined") window.addEventListener("touchstart", event => { touched = event.touches[0]?.clientX < EDGE ? Date.now() : 0; }, { passive: true, capture: true });

/** The phone has already slid the last page in by itself, so whatever this step changes has to be in place at once. */
export const sweptBack = (event: PopStateEvent) =>
  (event as PopStateEvent & { hasUAVisualTransition?: boolean }).hasUAVisualTransition === true || Date.now() - touched < LASTS_MS;
