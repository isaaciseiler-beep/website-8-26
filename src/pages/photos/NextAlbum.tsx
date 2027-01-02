import { type MouseEvent, useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Arrows } from "@/components/ArrowButton";
import { motionReduced } from "@/hooks/useMotionPreference";
import { albumOrder, prepareAlbum } from "@/lib/albumOrder";
import { holdScroll } from "@/lib/holdScroll";
import { GLIDE } from "@/lib/motion";
import type { Album } from "@/lib/photoAlbums";
import { showStoredPhoto, sizedPhoto } from "@/lib/photoSize";
import { showIfLoaded } from "./showIfLoaded";

/** More photographs than any window shows at once, so the foot of it is never empty on the way up. */
const ENOUGH = 6;
const top = (part: Element) => part.getBoundingClientRect().top;

/**
 * The way on, like the next project's (NextProject.tsx): the next album's name over the top of that album, which runs off the foot of the window.
 * Pressed, this album's photographs and the next one's go up together, as if the page were one long scroll, until the next album stands where it
 * does on its own page. Then the two pages trade with no wipe. With less motion, an open menu or a new tab, it is an ordinary link.
 */
export default function NextAlbum({ album }: { album: Album }) {
  const to = `/photos?album=${encodeURIComponent(album.folder)}`;
  const last = album.location.lastIndexOf(" ") + 1;
  const navigate = useNavigate();
  const link = useRef<HTMLAnchorElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  const going = useRef(false);
  const gone = useRef(false);
  /** Its photographs are fetched as the end of this album comes near, so they are there by the time it is pressed. */
  const [near, setNear] = useState(false);
  useEffect(() => { gone.current = false; return () => { gone.current = true; }; }, []);
  useEffect(() => {
    if (!link.current || typeof IntersectionObserver === "undefined") { setNear(true); return; }
    const watch = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      watch.disconnect();
      setNear(true);
      void prepareAlbum(album);
    }, { rootMargin: "1200px 0px" });
    watch.observe(link.current);
    return () => watch.disconnect();
  }, [album]);

  const glide = async (event: MouseEvent<HTMLAnchorElement>) => {
    if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (going.current) { event.preventDefault(); return; }
    const next = event.currentTarget;
    const page = next.parentElement;
    const first = page?.querySelector(":scope > .album-photo-grid");
    // Beside the menu or Terminal the page has moved over, and the next one starts in the middle.
    const aside = document.body.hasAttribute("data-site-sidebar-open") || document.querySelector(".visiting");
    if (!page?.animate || !first || !strip.current || motionReduced() || aside) return;
    event.preventDefault();
    going.current = true;
    const from = window.location.href;

    // Stays as far up as the pointer had brought it, so only the page itself moves from here.
    next.style.setProperty("--rise", `${-parseFloat(getComputedStyle(strip.current).translate.split(" ")[1] ?? "0")}px`);
    const release = holdScroll();
    next.dataset.going = "";
    const way = top(strip.current) - (top(first) + window.scrollY);
    next.querySelector(".album-next-title")?.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, easing: "ease-out", fill: "forwards" });
    await Promise.all([prepared(album), page.animate([{ transform: "translateY(0)" }, { transform: `translateY(${-way}px)` }], GLIDE).finished.catch(() => {})]);
    release();
    // Something else was chosen on the way.
    if (!gone.current && window.location.href === from) navigate(to, { state: { inPlace: true } });
  };

  return <Link ref={link} className="album-next" to={to} aria-label={`Next album: ${album.location}`} onClick={event => { void glide(event); }}>
    <div className="album-next-title"><small>Next</small>{album.location.slice(0, last)}<span>{album.location.slice(last)}<Arrows /></span></div>
    <div ref={strip} className="album-next-strip"><div className="album-photo-grid">
      {albumOrder(album).slice(0, near ? ENOUGH : 1).map(photo => <span key={photo} className="photo-tile album-photo-tile loading-frame">
        {near && <img ref={showIfLoaded} src={sizedPhoto(photo, "tile")} onLoad={event => showIfLoaded(event.currentTarget)} onError={event => showStoredPhoto(event.currentTarget, photo)} alt="" decoding="async" />}
      </span>)}
    </div></div>
  </Link>;
}

/** Its top photographs, or a moment's wait if they are slow. */
const prepared = (album: Album) => Promise.race([prepareAlbum(album), new Promise(resolve => window.setTimeout(resolve, 1200))]);
