import { MOTION_EASE_FOLD } from "@/lib/motion";

/** A picture frame marked with `data-picture` flies to the frame with the same name on the next page. */
export type Box = { left: number; top: number; width: number; height: number };
export type Framing = { frame: Box; radius: number; focus: [number, number] };
type Held = Framing & { name: string; src: string; natural: [number, number] };

const DURATION = 640;
const PROJECT = /^\/projects\/([^/]+)$/;
const find = (name: string) => document.querySelector<HTMLElement>(`[data-picture="${CSS.escape(name)}"]`);
const onScreen = ({ top, height }: Box) => top + height > 0 && top < innerHeight;

function framing(element: HTMLElement): Framing {
  const { left, top, width, height } = element.getBoundingClientRect();
  const image = element.querySelector("img");
  const focus = image ? getComputedStyle(image).objectPosition.split(" ").map(part => part.endsWith("%") ? parseFloat(part) / 100 : 0.5) : [];
  return { frame: { left, top, width, height }, radius: parseFloat(getComputedStyle(element).borderTopLeftRadius) || 0, focus: [focus[0] ?? 0.5, focus[1] ?? 0.5] };
}

/** Where a covering image is drawn, and how much of each side its frame hides. All in the image's own pixels. */
export function placePicture({ frame, focus }: Framing, [width, height]: [number, number]) {
  const scale = Math.max(frame.width / width, frame.height / height);
  const hiddenX = width - frame.width / scale;
  const hiddenY = height - frame.height / scale;
  const [left, top] = [hiddenX * focus[0], hiddenY * focus[1]];
  return { scale, x: frame.left - left * scale, y: frame.top - top * scale, hidden: [top, hiddenX - left, hiddenY - top, left] as const };
}

/** Remembers the picture shared by two pages, while the first is still on screen. */
export function holdPicture(from: string, to: string): Held | null {
  const name = PROJECT.exec(to)?.[1] ?? PROJECT.exec(from)?.[1];
  const element = name ? find(name) : null;
  const image = element?.querySelector("img");
  if (!name || !element || !image?.complete || !image.naturalWidth) return null;
  const held = framing(element);
  return onScreen(held.frame) ? { ...held, name, src: image.currentSrc || image.src, natural: [image.naturalWidth, image.naturalHeight] } : null;
}

/** Flies a held picture to its place on the new page. Returns a way to end the flight early. */
export function landPicture(held: Held): (() => void) | null {
  const target = find(held.name);
  if (!target) return null;
  const landing = framing(target);
  if (!landing.frame.width || !onScreen(landing.frame)) return null;
  const [width, height] = held.natural;
  const picture = document.createElement("img");
  picture.src = held.src;
  picture.alt = "";
  picture.setAttribute("aria-hidden", "true");
  // It is laid on the page, not the window, so scrolling carries it along.
  picture.style.cssText = `position:absolute;left:${scrollX}px;top:${scrollY}px;width:${width}px;height:${height}px;max-width:none;transform-origin:0 0;pointer-events:none;z-index:50;will-change:transform,clip-path`;
  const pose = (at: Framing) => {
    const { scale, x, y, hidden } = placePicture(at, held.natural);
    return { transform: `translate(${x}px, ${y}px) scale(${scale})`, clipPath: `inset(${hidden.map(side => `${side}px`).join(" ")} round ${at.radius / scale}px)` };
  };
  // The page may hold a stray horizontal pixel; clip the traveller to the window.
  const layer = document.createElement("div");
  layer.className = "picture-flight";
  layer.style.cssText = "position:absolute;inset:0 0 auto;height:0;pointer-events:none";
  layer.append(picture);
  document.body.append(layer);
  target.style.opacity = "0";
  let over = false;
  const end = () => {
    if (over) return;
    over = true;
    target.style.opacity = "";
    // The page's own picture may differ, so the traveller dissolves into it.
    const fade = picture.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, easing: "ease-out", fill: "forwards" });
    fade.onfinish = fade.oncancel = () => layer.remove();
  };
  const flight = picture.animate([pose(held), pose(landing)], { duration: DURATION, easing: `cubic-bezier(${MOTION_EASE_FOLD.join(",")})`, fill: "forwards" });
  flight.onfinish = end;
  return () => { over = true; target.style.opacity = ""; layer.remove(); };
}
