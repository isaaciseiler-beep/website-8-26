import { MOTION_EASE_FOLD } from "@/lib/motion";

/** A picture frame marked with `data-picture` flies to the frame with the same name on the next page. */
export type Box = { left: number; top: number; width: number; height: number };
export type Framing = { frame: Box; radius: number; focus: [number, number]; /** How much of each side is cut away. */ cut?: number };
type Held = Framing & { name: string; src: string; natural: [number, number] };

const DURATION = 640;
const PROJECT = /^\/projects\/([^/]+)$/;
const find = (name: string) => document.querySelector<HTMLElement>(`[data-picture="${CSS.escape(name)}"]`);
const onScreen = ({ top, height }: Box) => top + height > 0 && top < innerHeight;

function framing(element: HTMLElement): Framing {
  const { left, top, width, height } = element.getBoundingClientRect();
  const image = element instanceof HTMLImageElement ? element : element.querySelector("img");
  const focus = image ? getComputedStyle(image).objectPosition.split(" ").map(part => part.endsWith("%") ? parseFloat(part) / 100 : 0.5) : [];
  // The photo roller uncovers its photos with a clip, so the box is wider than what shows.
  const cut = Number(/^inset\(0px ([\d.]+)px\)$/.exec(getComputedStyle(element).clipPath)?.[1] ?? 0);
  return { cut, frame: { left, top, width, height }, radius: parseFloat(getComputedStyle(element).borderTopLeftRadius) || 0, focus: [focus[0] ?? 0.5, focus[1] ?? 0.5] };
}

/** Where a covering image is drawn, and how much of each side its frame hides. All in the image's own pixels. */
export function placePicture({ frame, focus, cut = 0 }: Framing, [width, height]: [number, number]) {
  const scale = Math.max(frame.width / width, frame.height / height);
  const hiddenX = width - frame.width / scale;
  const hiddenY = height - frame.height / scale;
  const [left, top] = [hiddenX * focus[0], hiddenY * focus[1]];
  return { scale, x: frame.left - left * scale, y: frame.top - top * scale, hidden: [top, hiddenX - left + cut / scale, hiddenY - top, left + cut / scale] as const };
}

/** Remembers a picture as it is on screen now. */
export function holdElement(element: HTMLElement | null, name = ""): Held | null {
  const images = element instanceof HTMLImageElement ? [element] : [...element?.querySelectorAll("img") ?? []];
  // An album cover stacks two photographs. The one on show is the one that leaves.
  const image = images.filter(each => each.style.opacity !== "0").pop() ?? images[0];
  if (!element || !image?.complete || !image.naturalWidth) return null;
  const held = framing(element);
  return onScreen(held.frame) ? { ...held, name, src: image.currentSrc || image.src, natural: [image.naturalWidth, image.naturalHeight] } : null;
}

/** What two pages share: a project's main picture, or an album's cover. */
const shared = (path: string) => {
  const url = new URL(path, "https://seiler.page");
  const album = url.pathname === "/photos" && url.searchParams.get("album");
  return album ? `album:${album}` : PROJECT.exec(url.pathname)?.[1];
};

/** Remembers the picture shared by two pages, while the first is still on screen. */
export function holdPicture(from: string, to: string): Held | null {
  const name = shared(to) ?? shared(from);
  return name ? holdElement(find(name), name) : null;
}

/** Flies a held picture to its place on the new page. Returns a way to end the flight early. */
export function landPicture(held: Held): (() => void) | null {
  const target = find(held.name);
  return target && flyPicture(held, target);
}

/** Flies a held picture onto an element. `over` keeps it above the full-screen view, fixed to the window. */
export function flyPicture(held: Held, target: HTMLElement, { duration = DURATION, over: above = false } = {}): (() => void) | null {
  const landing = framing(target);
  if (!landing.frame.width || !onScreen(landing.frame)) return null;
  const [width, height] = held.natural;
  const picture = document.createElement("img");
  picture.src = held.src;
  picture.alt = "";
  picture.setAttribute("aria-hidden", "true");
  // It is laid on the page, not the window, so scrolling carries it along.
  picture.style.cssText = `position:absolute;left:${above ? 0 : scrollX}px;top:${above ? 0 : scrollY}px;width:${width}px;height:${height}px;max-width:none;transform-origin:0 0;pointer-events:none;z-index:50;will-change:transform,clip-path`;
  const pose = (at: Framing) => {
    const { scale, x, y, hidden } = placePicture(at, held.natural);
    return { transform: `translate(${x}px, ${y}px) scale(${scale})`, clipPath: `inset(${hidden.map(side => `${side}px`).join(" ")} round ${at.radius / scale}px)` };
  };
  // The page may hold a stray horizontal pixel; clip the traveller to the window.
  const layer = document.createElement("div");
  layer.className = "picture-flight";
  layer.style.cssText = above ? "position:fixed;inset:0;overflow:hidden;pointer-events:none;z-index:101" : "position:absolute;inset:0 0 auto;height:0;pointer-events:none";
  layer.append(picture);
  document.body.append(layer);
  target.style.visibility = "hidden";
  let over = false;
  const end = () => {
    if (over) return;
    over = true;
    target.style.visibility = "";
    // The page's own picture may differ, so the traveller dissolves into it.
    const fade = picture.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, easing: "ease-out", fill: "forwards" });
    fade.onfinish = fade.oncancel = () => layer.remove();
  };
  const flight = picture.animate([pose(held), pose(landing)], { duration, easing: `cubic-bezier(${MOTION_EASE_FOLD.join(",")})`, fill: "forwards" });
  flight.onfinish = end;
  return () => { over = true; target.style.visibility = ""; layer.remove(); };
}

/** Keeps a copy of what is on screen and fades it out over whatever replaces it. Take it before the change, and call the result after. */
export function keepLeaving(element: HTMLElement | null, without = ""): (() => void) | null {
  if (!element?.animate) return null;
  const { left, top, width } = element.getBoundingClientRect();
  const copy = element.cloneNode(true) as HTMLElement;
  copy.removeAttribute("id");
  const [from, to] = [[...element.querySelectorAll<HTMLElement>(".photo-tile")], [...copy.querySelectorAll<HTMLElement>(".photo-tile")]];
  // Only the photographs in view are worth copying. The rest keep their places, empty.
  from.forEach((tile, index) => {
    if (!onScreen(tile.getBoundingClientRect())) to[index].replaceChildren();
    if (without && tile.dataset.picture === without) to[index].style.visibility = "hidden";
  });
  copy.querySelectorAll("[tabindex], a, button").forEach(each => each.setAttribute("tabindex", "-1"));
  const layer = document.createElement("div");
  layer.className = "picture-flight";
  layer.setAttribute("aria-hidden", "true");
  layer.setAttribute("inert", "");
  layer.style.cssText = "position:fixed;inset:0;overflow:hidden;pointer-events:none;z-index:30";
  const place = document.createElement("div");
  place.style.cssText = `position:absolute;left:${left}px;top:${top}px;width:${width}px`;
  place.append(copy);
  layer.append(place);
  return () => {
    document.body.append(layer);
    const fade = layer.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 420, easing: "cubic-bezier(.45, 0, .2, 1)", fill: "forwards" });
    fade.onfinish = fade.oncancel = () => layer.remove();
  };
}
