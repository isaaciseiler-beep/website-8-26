import { type RefObject, useEffect } from "react";

const REACH = 68;

/** Pulling the conversation left uncovers when each message was sent. Letting go puts it back. */
export function useTimesDrag(scroller: RefObject<HTMLElement>, on: boolean) {
  useEffect(() => {
    const element = scroller.current;
    if (!on || !element) return;
    let start: { x: number; y: number; id: number } | null = null;
    let pulling = false, wheel = 0, timer = 0;
    // The further it goes, the harder it pulls back.
    const show = (pull: number) => {
      const shift = pull <= 0 ? 0 : REACH * (1 - Math.exp(-pull / REACH));
      element.style.setProperty("--pull", `${shift.toFixed(1)}px`);
      element.style.setProperty("--told", (shift / REACH).toFixed(2));
    };
    const rest = () => { start = null; pulling = false; wheel = 0; delete element.dataset.pulling; element.style.removeProperty("--pull"); element.style.removeProperty("--told"); };
    const down = (event: PointerEvent) => {
      const target = event.target as Element;
      if (!event.isPrimary || event.button || target.closest("input, textarea, [data-held]")) return;
      // A mouse on a message selects its words, so it pulls only from the space around them.
      if (event.pointerType === "mouse" && target.closest(".ask-bubble, button, a")) return;
      start = { x: event.clientX, y: event.clientY, id: event.pointerId };
    };
    const move = (event: PointerEvent) => {
      if (!start || event.pointerId !== start.id) return;
      const pull = start.x - event.clientX;
      if (!pulling) {
        if (Math.abs(event.clientY - start.y) > 10) { start = null; return; }
        if (pull < 8 || pull < Math.abs(event.clientY - start.y) * 1.4) return;
        pulling = true;
        element.dataset.pulling = "";
        element.setPointerCapture?.(event.pointerId);
      }
      show(pull - 8);
    };
    const up = () => {
      if (pulling) window.addEventListener("click", stop, { capture: true, once: true });
      window.setTimeout(() => window.removeEventListener("click", stop, { capture: true }));
      rest();
    };
    const stop = (event: Event) => { event.preventDefault(); event.stopPropagation(); };
    // Two fingers on a trackpad do the same, without sending the browser forward a page.
    const roll = (event: WheelEvent) => {
      if (Math.abs(event.deltaX) <= Math.abs(event.deltaY) || event.deltaX <= 0 && !wheel) return;
      event.preventDefault();
      wheel = Math.max(0, wheel + event.deltaX);
      element.dataset.pulling = "";
      show(wheel);
      window.clearTimeout(timer);
      timer = window.setTimeout(rest, 180);
    };
    element.addEventListener("pointerdown", down);
    element.addEventListener("pointermove", move);
    element.addEventListener("pointerup", up);
    element.addEventListener("pointercancel", rest);
    element.addEventListener("wheel", roll, { passive: false });
    return () => {
      window.clearTimeout(timer);
      rest();
      element.removeEventListener("pointerdown", down);
      element.removeEventListener("pointermove", move);
      element.removeEventListener("pointerup", up);
      element.removeEventListener("pointercancel", rest);
      element.removeEventListener("wheel", roll);
    };
  }, [on, scroller]);
}
