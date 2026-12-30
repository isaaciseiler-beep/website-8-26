import { createPortal, flushSync } from "react-dom";
import { keepLeaving } from "@/lib/pictureFlight";
import { useSidebarState } from "@/lib/siteChrome";
import { usePageVisible } from "@/hooks/useMotionPreference";
import { motionReduced } from "@/hooks/useMotionPreference";
import { useMotionPreference as useReducedMotion } from "@/hooks/useMotionPreference";
import { useState, useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Link, useSearchParams, useLocation, useNavigate } from "react-router-dom";
import "./photo-home.css";
import Sidebar from "@/components/Sidebar";
import SiteHeader from "@/components/SiteHeader";
import PhotoPreview from "@/components/PhotoPreview";
import { preloadImage, isLowDataConnection } from "@/lib/imagePreload";
import { albumOrder, prepareAlbum, shuffleArray } from "@/lib/albumOrder";
import { albums, coverFor, type Album, type Continent } from "@/lib/photoAlbums";
import { showStoredPhoto, sizedPhoto } from "@/lib/photoSize";
import { HEADER_SCROLL_OFFSET } from "@/lib/scroll";
import { shouldRestoreInitialScrollFor } from "@/lib/navigationScroll";
import { MOTION_DURATION, MOTION_EASE, MOTION_EASE_ENTER } from "@/lib/motion";

declare global { interface Window { albumOrder?: string[] } }

const continents: ("All" | Continent)[] = ["All", "Asia", "Europe", "Oceania", "North America"];

const GALLERY_SCROLL_OFFSET = HEADER_SCROLL_OFFSET + 12;
const EASE = MOTION_EASE_ENTER;
const EASE_TEXT = MOTION_EASE;

// One order per document load; filtering and opening an album never reshuffle it.
// The page may have picked it already, to start the first covers early (generate-project-preview-pages).
const early = (typeof window === "undefined" ? [] : window.albumOrder ?? []).map(folder => albums.find(album => album.folder === folder)).filter((album): album is Album => Boolean(album));
const shuffledAlbums = early.length === albums.length ? early : shuffleArray(albums);

/** A photograph that is already here shows at once, so it doesn't dip to grey while the last page fades. */
const showIfLoaded = (image: HTMLImageElement | null) => { if (image?.complete && image.naturalWidth) image.dataset.loaded = ""; };

const AlbumCover = ({ album, first }: { album: Album; first: boolean }) => {
  const [hovering, setHovering] = useState(false);
  const [flashIdx, setFlashIdx] = useState(-1);
  const [decodedSrcs, setDecodedSrcs] = useState<Set<string>>(() => new Set([coverFor(album)]));
  const [arrived, setArrived] = useState(false);
  const coverImage = useRef<HTMLImageElement>(null);
  useLayoutEffect(() => { if (coverImage.current?.complete && coverImage.current.naturalWidth) setArrived(true); }, []);
  const reduced = useReducedMotion();
  const visible = usePageVisible();
  const photos = useMemo(() => albumOrder(album), [album]);
  const readyHoverPhotos = photos.filter((src) => src !== coverFor(album) && decodedSrcs.has(src));
  const photoCount = readyHoverPhotos.length;

  useEffect(() => {
    if (!hovering || isLowDataConnection()) return;

    photos.slice(0, 2).forEach((src) => {
      void preloadImage(sizedPhoto(src, "cover"), { decode: true, fetchPriority: "low" }).then((loaded) => {
        if (!loaded) return;
        setDecodedSrcs((current) => {
          if (current.has(src)) return current;
          const next = new Set(current);
          next.add(src);
          return next;
        });
      });
    });
  }, [hovering, photos]);

  useEffect(() => {
    setFlashIdx(-1);
    if (!hovering || reduced || !visible || !photoCount) return;
    // One preview after intent is established, then hold until focus/hover leaves.
    const timer = window.setTimeout(() => setFlashIdx(0), 340);
    return () => window.clearTimeout(timer);
  }, [hovering, reduced, visible, photoCount]);

  const cover = coverFor(album);
  const uniqueSrcs = [...new Set([cover, ...readyHoverPhotos])];
  const activeImage = !reduced && visible && hovering && flashIdx >= 0 ? readyHoverPhotos[flashIdx] ?? cover : cover;
  const prepare = () => void prepareAlbum(album);

  return (
    <Link
      to={`/photos?album=${encodeURIComponent(album.folder)}`}
      state={{ fromGallery: true }}
      aria-label={`Open ${album.location} album`}
      className="photo-tile"
      onPointerEnter={event => { if (event.pointerType !== "touch") { setHovering(true); prepare(); } }}
      onFocus={event => { if (event.currentTarget.matches(":focus-visible")) setHovering(true); prepare(); }}
      onBlur={() => setHovering(false)}
      onPointerLeave={() => setHovering(false)}
      onTouchStart={prepare}
    >
      <div className="aspect-[2/3] overflow-hidden relative">
        {uniqueSrcs.map((src) => (
          <img
            key={src}
            ref={src === cover ? coverImage : undefined}
            src={sizedPhoto(src, "cover")}
            onError={event => showStoredPhoto(event.currentTarget, src)}
            onLoad={src === cover ? () => setArrived(true) : undefined}
            data-primary-cover={src === cover ? "true" : undefined}
            alt=""
            className="absolute inset-0 w-full h-full object-cover"
            style={{
              opacity: arrived && (src === cover || src === activeImage) ? 1 : 0,
              transition: reduced ? "none" : "opacity var(--motion-base) var(--motion-ease)",
            }}
            loading={first ? "eager" : "lazy"}
            decoding="async"
            fetchpriority={first ? "high" : "auto"}
          />
        ))}
      </div>
      <span className="photo-hover-label" aria-hidden="true">{album.location}</span>
    </Link>
  );
};

const LocationTabs = ({ filter, onSelect }: { filter: string; onSelect: (location: string) => void }) => {
  const tabs = useRef<HTMLDivElement>(null);
  const reducedMotion = useReducedMotion();
  useEffect(() => {
    const strip = tabs.current;
    const selected = strip?.querySelector<HTMLElement>('[aria-selected="true"]');
    if (!strip || !selected) return;
    const frame = strip.getBoundingClientRect();
    const item = selected.getBoundingClientRect();
    const delta = item.left < frame.left ? item.left - frame.left : item.right > frame.right ? item.right - frame.right : 0;
    if (delta) strip.scrollTo({ left: strip.scrollLeft + delta, behavior: reducedMotion ? 'instant' : 'smooth' });
  }, [filter, reducedMotion]);
  return <div ref={tabs} className="work-library-tabs" role="tablist" aria-label="Filter albums">
    {continents.map((location, index) => <button key={location} type="button" role="tab" aria-selected={filter === location} tabIndex={filter === location ? 0 : -1}
      onKeyDown={event => {
        if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
        event.preventDefault();
        const next = event.key === 'Home' ? 0 : event.key === 'End' ? continents.length - 1 : (index + (event.key === 'ArrowRight' ? 1 : -1) + continents.length) % continents.length;
        onSelect(continents[next]); tabs.current?.querySelectorAll<HTMLButtonElement>('[role="tab"]')[next]?.focus({ preventScroll: true });
      }} onClick={() => onSelect(location)} className={`pill-tab ${filter === location ? "is-active" : ""}`}>
      <span className="pill-tab-label">{location}</span>
    </button>)}
  </div>;
};

const PhotosPage = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const reduceMotion = useReducedMotion();
  const [filter, setFilter] = useState("All");
  const openAlbum = albums.find(album => album.folder === searchParams.get("album"))?.location ?? null;
  const [sidebarOpen, setSidebarOpen] = useSidebarState();

  const filtered = filter === "All" ? shuffledAlbums : shuffledAlbums.filter(album => album.continent === filter);
  const currentAlbum = openAlbum ? albums.find((a) => a.location === openAlbum) : null;
  const lead = location.state?.lead;
  const currentAlbumPhotos = useMemo(() => currentAlbum ? albumOrder(currentAlbum, lead) : [], [currentAlbum, lead]);
  // A full-screen photo is a step in the browser's history, so Back puts it away and stays in the album.
  const shown = currentAlbumPhotos.indexOf(location.state?.photograph);
  const previewIdx = shown < 0 ? null : shown;
  const show = (index: number) => navigate(location.pathname + location.search, { replace: previewIdx !== null, state: { ...location.state, photograph: currentAlbumPhotos[index] } });
  const closing = useRef(false);
  useEffect(() => { closing.current = false; }, [location.key]);
  const closePhoto = () => { if (closing.current || previewIdx === null) return; closing.current = true; navigate(-1); };
  const previewImages = currentAlbumPhotos;

  const selectLocation = (location: string) => {
    if (location === filter) return;
    // The old photographs fade over the new ones, which are already in place at the top.
    const leave = reduceMotion ? null : keepLeaving(document.getElementById("photo-gallery"));
    flushSync(() => setFilter(location));
    window.scrollTo({ top: 0, behavior: "instant" });
    leave?.();
    if (searchParams.has("album")) { const next = new URLSearchParams(searchParams); next.delete("album"); setSearchParams(next); }
  };

  const goBack = () => {
    if (!openAlbum) { if (window.history.state?.idx > 0) navigate(-1); else navigate("/"); return; }
    if (location.state?.fromGallery) navigate(-1); else setSearchParams({}, { state: { restoreGallery: true } });
  };

  const handleSidebarToggle = () => {
    setSidebarOpen((open) => !open);
  };

  return (
    <div className="relative min-h-screen bg-background text-foreground overflow-x-clip">
      <Sidebar
        open={sidebarOpen}
        onToggle={handleSidebarToggle}
        onClose={() => setSidebarOpen(false)}
        showToggle={false}
      />

      <motion.div
      >
        <motion.main
          className="photos-start"
          initial={false}
        >
          <div className="photo-route-content">
            {openAlbum && currentAlbum ? (
              <motion.div
                key={`album-${openAlbum}`}
                initial={false}
                transition={{ duration: reduceMotion ? 0 : MOTION_DURATION.fast, ease: EASE }}
                className="photos-shell"
              >
                <h1 className="sr-only">{currentAlbum.location}</h1>
                <div className="album-photo-grid">
                  {Array.from({ length: Math.ceil(currentAlbumPhotos.length / 2) }, (_, row) => <div className={`album-photo-row${row % 2 ? ' album-photo-row--reverse' : ''}`} key={row}>
                    {currentAlbumPhotos.slice(row * 2, row * 2 + 2).map((photo, column) => {
                      const index = row * 2 + column;
                      return <button type="button" key={photo} data-photo={index}
                        className={`photo-tile album-photo-tile${column === (row % 2 ? 0 : 1) ? ' album-photo-tile--square' : ''}`}
                        aria-label={`Open ${currentAlbum.location} photograph ${index + 1}`} onClick={() => show(index)}>
                        <img ref={showIfLoaded} src={sizedPhoto(photo, "tile")} onLoad={event => { event.currentTarget.dataset.loaded = ""; }} onError={event => showStoredPhoto(event.currentTarget, photo)} alt="" loading={index < 4 ? "eager" : "lazy"} decoding={index < 4 ? "sync" : "async"} fetchpriority={index < 2 ? "high" : "auto"}/>
                      </button>;
                    })}
                  </div>)}
                </div>

              </motion.div>
            ) : (
              <motion.div
                key="overview"
                style={{ minHeight: `calc(100svh - ${GALLERY_SCROLL_OFFSET}px)` }}
                initial={false}
                transition={{ duration: reduceMotion ? 0 : MOTION_DURATION.fast, ease: EASE }}
                className="photos-shell photo-overview-shell"
              >
                <h1 className="sr-only">Photos</h1>
                <div id="photo-gallery" className="site-corner photo-album-gallery">
                  {filtered.map((album, i) => (
                    <motion.div
                      key={album.location}
                      initial={false}
                    >
                      <AlbumCover album={album} first={i < 6} />
                    </motion.div>
                  ))}
                </div>
              </motion.div>
            )}
          </div>

          {/* Room for the last row to clear the bar of places. */}
          <div className="h-24" />
        </motion.main>

      </motion.div>

      {/* Outside the page, so it holds its place while the menu moves the page. */}
      {createPortal(<AnimatePresence>
        {!openAlbum && !sidebarOpen && previewIdx === null && <motion.div
          className="photo-location-ticker"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: reduceMotion ? 0 : MOTION_DURATION.base, ease: MOTION_EASE } }}
          transition={{ duration: reduceMotion ? 0 : MOTION_DURATION.reveal, ease: MOTION_EASE }}
        >
          <LocationTabs filter={filter} onSelect={selectLocation}/>
        </motion.div>}
      </AnimatePresence>, document.body)}

      {createPortal(<button type="button" className="photos-back" data-away={sidebarOpen || undefined} onClick={goBack}>Back</button>, document.body)}

      <PhotoPreview
        images={previewImages}
        currentIndex={previewIdx}
        onClose={closePhoto}
        onNavigate={show}
      />

      <SiteHeader
        open={sidebarOpen}
        onToggle={handleSidebarToggle}
      />
    </div>
  );
};

export default PhotosPage;
