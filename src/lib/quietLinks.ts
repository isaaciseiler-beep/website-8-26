/**
 * Browsers print a link's address in the corner of the window while a mouse rests on it. This keeps that corner empty.
 *
 * The address is taken off only the link under the mouse, and put back the moment anything could need it: a press of
 * any button (so clicks, new tabs, the right-click menu and drags all see a real link), a key, a copy, or the mouse
 * moving on. Touch never triggers it, and every link keeps its address in the page's HTML.
 */

const ADDRESS = "data-href";

/** Matches a link whether or not the mouse is resting on it. */
export const ANY_LINK = `a:is([href],[${ADDRESS}])`;

/** A link's address as written, even while the mouse is resting on it. */
export const linkAddress = (link: Element) => link.getAttribute("href") ?? link.getAttribute(ADDRESS);

const linkAt = (target: EventTarget | null) => target instanceof Element ? target.closest<HTMLAnchorElement>(ANY_LINK) : null;

export function installQuietLinks() {
  let quiet: HTMLAnchorElement | null = null;
  let added: string[] = [];
  let touch = false;

  const restore = () => {
    const link = quiet;
    if (!link) return;
    quiet = null;
    rewritten.disconnect();
    const address = link.getAttribute(ADDRESS);
    // The address goes back before the stand-ins leave, so a focused link never loses focus.
    if (address !== null && !link.hasAttribute("href")) link.setAttribute("href", address);
    link.removeAttribute(ADDRESS);
    if (added.includes("role") && link.getAttribute("role") === "link") link.removeAttribute("role");
    if (added.includes("tabindex") && link.getAttribute("tabindex") === "0") link.removeAttribute("tabindex");
  };

  const hush = (link: HTMLAnchorElement) => {
    const address = link.getAttribute("href");
    if (address === null) return;
    quiet = link;
    // Without an address a link stops being one to screen readers and the Tab key, so say both outright.
    added = [];
    if (!link.hasAttribute("role")) { link.setAttribute("role", "link"); added.push("role"); }
    if (!link.hasAttribute("tabindex")) { link.setAttribute("tabindex", "0"); added.push("tabindex"); }
    link.setAttribute(ADDRESS, address);
    link.removeAttribute("href");
    rewritten.observe(link, { attributes: true, attributeFilter: ["href"] });
  };

  // React may write a new address on the link under the mouse. Keep the new one, and keep it quiet.
  const rewritten = new MutationObserver(() => {
    const address = quiet?.getAttribute("href");
    if (!quiet || address == null) return;
    quiet.setAttribute(ADDRESS, address);
    quiet.removeAttribute("href");
  });

  // Listens to mouse events, not pointer events: those come first, so prefetching on hover still sees the address.
  const over = (event: MouseEvent) => {
    if (touch || event.buttons) return;
    const link = linkAt(event.target);
    if (link === quiet) return;
    restore();
    if (link) hush(link);
  };
  const pointer = (event: PointerEvent) => { touch = event.pointerType === "touch"; };
  const left = (event: MouseEvent) => { if (!event.relatedTarget) restore(); };
  // Once a click has done its work, the mouse is usually still on the link.
  const clicked = (event: MouseEvent) => {
    restore();
    const link = linkAt(event.target);
    if (link && event.detail && !touch) window.setTimeout(() => { if (!quiet && link.isConnected && link.matches(":hover")) hush(link); });
  };

  const listeners: [string, (event: never) => void][] = [
    ["pointerover", pointer], ["pointerdown", (event: PointerEvent) => { pointer(event); restore(); }], ["mousedown", restore],
    ["mouseover", over], ["mousemove", over], ["mouseout", left], ["click", clicked],
    ["keydown", restore], ["copy", restore], ["contextmenu", restore], ["dragstart", restore], ["beforeprint", restore], ["blur", (event: FocusEvent) => { if (event.target === window) restore(); }], ["pagehide", restore],
  ];
  const on = { capture: true, passive: true };
  listeners.forEach(([name, run]) => window.addEventListener(name, run as EventListener, on));
  return () => { restore(); listeners.forEach(([name, run]) => window.removeEventListener(name, run as EventListener, on)); };
}
