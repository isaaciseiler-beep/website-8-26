import { type KeyboardEvent, type ReactNode, useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { PHOTOS } from "@/components/PhotoRoll";
import { pileOpacity } from "@/lib/photoStill";
import { albumOf, COUNT, REST, useFade, useKept, usePile } from "./photoStillParts";
import "./photo-still.css";

/** One large still photo with every place named below it. Pointing at a name lights it, and its photo fades in where the last one was. The photo and the name both open the album. */
export default function PhotoNames({ children }: { children?: ReactNode }) {
  const [start, keep] = useKept();
  const { frame, images, pile, unpack, whenReady } = usePile(start);
  /** The name that is lit, and the photo that is up. The photo follows once the pointer rests. */
  const [lit, setLit] = useState(start);
  const [shown, setShown] = useState(start);
  const links = useRef<(HTMLAnchorElement | null)[]>([]);
  const rest = useRef(0);
  const touch = useRef(false);
  useEffect(() => () => clearTimeout(rest.current), []);
  useFade(shown, 7, useCallback(shares => pileOpacity(shares).forEach((opacity, index) => {
    const image = images.current[index];
    if (!image) return;
    image.style.visibility = opacity ? "visible" : "hidden";
    image.style.opacity = opacity.toFixed(3);
  }), [images]));

  const light = (index: number, wait: number) => {
    clearTimeout(rest.current);
    setLit(index);
    keep(index);
    void unpack(index);
    rest.current = window.setTimeout(() => whenReady(index, () => setShown(index)), wait);
  };
  const key = (event: KeyboardEvent) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const to = { ArrowRight: lit + 1, ArrowDown: lit + 1, ArrowLeft: lit - 1, ArrowUp: lit - 1, Home: 0, End: COUNT - 1 }[event.key];
    if (to === undefined) return;
    event.preventDefault();
    links.current[Math.max(0, Math.min(COUNT - 1, to))]?.focus({ preventScroll: true });
  };

  return <>
    <div ref={frame} className="photo-still pulse-frame">
      <Link {...albumOf(lit)} tabIndex={-1} aria-hidden="true" draggable={false}>{pile}</Link>
    </div>
    <div className="photo-still-line">
      <ul className="photo-names" aria-label="Photo albums" onKeyDown={key} onPointerDown={event => { touch.current = event.pointerType !== "mouse"; }}>
        {PHOTOS.map(({ folder, location }, index) => <li key={folder}>
          <Link ref={node => { links.current[index] = node; }} {...albumOf(index)} data-lit={index === lit || undefined} tabIndex={index === lit ? 0 : -1} draggable={false}
            onPointerEnter={event => { if (event.pointerType === "mouse" && index !== lit) light(index, REST); }}
            onFocus={event => { if (index !== lit && event.currentTarget.matches(":focus-visible")) light(index, 0); }}
            onClick={event => {
              // The first tap shows the photo, and the next opens the album.
              if (event.detail === 0 || !touch.current || index === lit) return;
              event.preventDefault();
              light(index, 0);
            }}>{location}</Link>
        </li>)}
      </ul>
      {children}
    </div>
  </>;
}
