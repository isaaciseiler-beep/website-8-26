import { useEffect, useRef } from "react";

const marked = () => Boolean((window.history.state as { chat?: boolean } | null)?.chat);
/** The page on screen was left from an open chat, and Back has just returned to it. */
export const chatInHistory = () => typeof window !== "undefined" && marked();

/**
 * Opening the chat over a phone's page is a step in the browser's history, so Back, or a swipe from the edge, puts it away.
 * The step keeps the router's own state and address, so no page changes.
 */
export function useBackCloses(phone: boolean, open: boolean, { onClose, onOpen }: { onClose: (atOnce: boolean) => void; onOpen: () => void }) {
  const live = useRef({ open, onClose, onOpen });
  live.current = { open, onClose, onOpen };
  const first = useRef(true);
  /** On its way back a step, which takes a moment. */
  const leaving = useRef(false);

  useEffect(() => {
    if (!phone) return;
    const step = () => window.history.pushState({ ...window.history.state, chat: true }, "");
    const popped = (event: PopStateEvent) => {
      if (leaving.current) {
        leaving.current = false;
        if (live.current.open && !marked()) step();
        return;
      }
      // Safari has already slid the page across, so there is nothing left to show.
      const atOnce = (event as PopStateEvent & { hasUAVisualTransition?: boolean }).hasUAVisualTransition === true;
      if (marked() && !live.current.open) live.current.onOpen();
      else if (!marked() && live.current.open) live.current.onClose(atOnce);
    };
    window.addEventListener("popstate", popped);
    return () => window.removeEventListener("popstate", popped);
  }, [phone]);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      // After a reload there is no conversation to come back to.
      if (!open && marked()) window.history.replaceState({ ...window.history.state, chat: undefined }, "");
      return;
    }
    if (!phone || leaving.current) return;
    if (open && !marked()) window.history.pushState({ ...window.history.state, chat: true }, "");
    else if (!open && marked()) { leaving.current = true; window.history.back(); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
}
