import { lazy, Suspense, useEffect, useRef, useState, type CSSProperties } from "react";
import { ArrowUpRight, Info } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import type { Map as MapboxMap, Marker as MapboxMarker } from "mapbox-gl";
import { photoMapEntries } from "@/lib/photoMap";
import { getMapboxToken } from "@/lib/mapboxToken";
import { driftPhotoGlobe, PHOTO_GLOBE_INITIAL_VIEW, PHOTO_GLOBE_MAPBOX_VIEW, PHOTO_GLOBE_VISIBLE_FRACTION, PHOTO_GLOBE_WHOLE_VIEW, layoutPhotoGlobePins, normalizeGlobeView, photoGlobePinGap, photoGlobePinSize, projectPhotoLocation, rotatePhotoGlobe, settlePhotoGlobePins, type GlobeView, type PinMemory } from "@/lib/photoGlobe";
import { motionReduced, useMotionPreference } from "@/hooks/useMotionPreference";
import { useTheme } from "@/components/ThemeProvider";
import "./photo-globe-footer.css";

const NativeSatelliteGlobe = lazy(() => import("./NativeSatelliteGlobe"));
const locations = photoMapEntries.filter(entry => Boolean(entry.albumFolder));
const albumHref = (folder: string) => `/photos?album=${encodeURIComponent(folder)}`;

type GlobeDrag = {
  originX: number;
  originY: number;
  x: number;
  y: number;
  time: number;
  velocityX: number;
  velocityY: number;
  diameter: number;
  view: GlobeView;
};

function measureMapboxHorizon(map: MapboxMap, diameter: number) {
  const center = diameter / 2;
  let sky = 0;
  let surface = center;
  // The globe has a fixed zoom and pitch. Find the crest after each resize.
  while (surface - sky > 0.5) {
    const y = (sky + surface) / 2;
    if (map.isPointOnSurface([center, y])) surface = y;
    else sky = y;
  }
  return surface;
}

interface PhotoGlobeProps {
  /** Shows the whole globe instead of its upper cap. */
  whole?: boolean;
}

export default function PhotoGlobeFooter({ whole = false }: PhotoGlobeProps) {
  const fraction = whole ? 1 : PHOTO_GLOBE_VISIBLE_FRACTION;
  const mapboxView = whole ? PHOTO_GLOBE_WHOLE_VIEW : PHOTO_GLOBE_MAPBOX_VIEW;
  // The whole globe is drawn a little closer, because Mapbox leaves a margin around it.
  const zoomOffset = whole ? -0.07 : -0.25;
  const initialView = whole ? PHOTO_GLOBE_WHOLE_VIEW : PHOTO_GLOBE_INITIAL_VIEW;
  const footer = useRef<HTMLElement>(null);
  const mapContainer = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapboxMap | null>(null);
  const [nearby, setNearby] = useState(false);
  const [viewport, setViewport] = useState({ diameter: 0, width: 0 });
  const pendingView = useRef<GlobeView | null>(null);
  const pendingFrame = useRef<number | null>(null);
  const [mapReady, setMapReady] = useState(false);
  const [view, setView] = useState<GlobeView>(initialView);
  const currentView = useRef(view);
  const coastFrame = useRef<number | null>(null);
  const [selected, setSelected] = useState("");
  const selectedRef = useRef(selected);
  selectedRef.current = selected;
  const [mapFailed, setMapFailed] = useState(false);
  const nativePinMemory = useRef<PinMemory>({ time: 0, offsets: [] });
  const mapPinMemory = useRef<PinMemory>({ time: 0, offsets: [] });
  const drag = useRef<GlobeDrag | null>(null);
  const location = useLocation();
  const { resolvedTheme } = useTheme();
  const token = getMapboxToken();
  const useMapbox = Boolean(token) && !mapFailed;

  useEffect(() => {
    const measure = () => {
      if (!footer.current || !mapContainer.current) return;
      const next = { diameter: mapContainer.current.clientWidth, width: footer.current.clientWidth };
      setViewport(current => current.diameter === next.diameter && current.width === next.width ? current : next);
    };
    const observer = new ResizeObserver(measure);
    if (footer.current) observer.observe(footer.current);
    measure();
    return () => {
      observer.disconnect();
      if (pendingFrame.current !== null) cancelAnimationFrame(pendingFrame.current);
      if (coastFrame.current !== null) cancelAnimationFrame(coastFrame.current);
    };
  }, []);

  useEffect(() => {
    const element = footer.current;
    if (!element) return;
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) { setNearby(true); observer.disconnect(); }
    }, { rootMargin: "500px" });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (location.hash !== "#photo-globe") return;
    const frame = requestAnimationFrame(() => footer.current?.scrollIntoView({ block: "start", behavior: "instant" }));
    return () => cancelAnimationFrame(frame);
  }, [location.hash, location.key]);

  useEffect(() => {
    if (!nearby || !useMapbox || !mapContainer.current) return;
    let disposed = false;
    let observer: ResizeObserver | undefined;
    const markers: MapboxMarker[] = [];
    const initialize = async () => {
      try {
        const [{ default: mapbox }] = await Promise.all([import("mapbox-gl"), import("mapbox-gl/dist/mapbox-gl.css")]);
        if (disposed || !mapContainer.current) return;
        if (!mapbox.supported()) { setMapFailed(true); return; }
        const size = mapContainer.current.clientWidth;
        const zoom = Math.log2(size * Math.PI / 512) + zoomOffset;
        const map = new mapbox.Map({
          container: mapContainer.current,
          accessToken: token,
          style: "mapbox://styles/mapbox/satellite-v9",
          projection: { name: "globe" },
          center: [mapboxView.longitude, mapboxView.latitude],
          zoom, minZoom: zoom, maxZoom: zoom,
          pitch: 0, bearing: 0,
          attributionControl: false,
          scrollZoom: false, boxZoom: false, doubleClickZoom: false,
          touchPitch: false, dragRotate: false, keyboard: false, fadeDuration: 0,
        });
        const canvas = map.getCanvas();
        canvas.tabIndex = -1;
        canvas.setAttribute("aria-hidden", "true");
        canvas.addEventListener("focus", () => mapContainer.current?.parentElement?.focus({ preventScroll: true }));
        map.touchZoomRotate.disableRotation();
        map.touchZoomRotate.disable();
        mapRef.current = map;
        map.addControl(new mapbox.AttributionControl({ compact: true }), "bottom-right");
        let horizon = 0;
        const updateHorizon = () => {
          horizon = measureMapboxHorizon(map, map.getContainer().clientWidth);
          footer.current?.style.setProperty("--photo-globe-mapbox-horizon", `${horizon}px`);
        };
        map.on("error", () => { if (!disposed && !map.loaded()) setMapFailed(true); });
        map.on("load", () => {
          if (disposed) return;
          updateHorizon();
          for (const layer of map.getStyle().layers ?? []) {
            if (layer.type === "raster") {
              map.setPaintProperty(layer.id, "raster-saturation", -1);
              // Lift the oceans off black, so the far side still reads as part of a globe.
              map.setPaintProperty(layer.id, "raster-brightness-min", 0.13);
            }
            if (layer.type === "symbol") map.setLayoutProperty(layer.id, "visibility", "none");
          }
          const background = getComputedStyle(footer.current ?? document.body).backgroundColor;
          map.setFog({ color: background, "high-color": background, "space-color": background, "horizon-blend": 0.015, "star-intensity": 0 });
          const anchors = locations.map(entry => {
            const anchor = document.createElement("button");
            anchor.type = "button";
            anchor.className = "photo-globe-pin";
            anchor.setAttribute("aria-label", `Select ${entry.location}`);
            anchor.innerHTML = '<span class="photo-globe-pin-image"></span><span class="photo-globe-pin-name" aria-hidden="true"></span>';
            (anchor.firstElementChild as HTMLElement).style.backgroundImage = `url("${entry.globeImage}")`;
            anchor.lastElementChild!.textContent = entry.location;
            anchor.addEventListener("pointerdown", event => event.stopPropagation());
            anchor.addEventListener("click", () => {
              selectedRef.current = entry.id;
              setSelected(entry.id);
              map.triggerRepaint();
            });
            const marker = new mapbox.Marker({ element: anchor, anchor: "center", occludedOpacity: 0 }).setLngLat(entry.coordinates).addTo(map);
            // Mapbox assigns role="img" to marker elements during construction.
            anchor.setAttribute("role", "button");
            markers.push(marker);
            return { anchor, entry, marker, offsetX: 0, offsetY: 0 };
          });
          const updatePins = () => {
            const center = map.getCenter();
            const view = { longitude: center.lng, latitude: center.lat };
            const width = footer.current?.clientWidth ?? 0;
            const points = locations.map(entry => {
              const { x, y } = map.project(entry.coordinates);
              return { x, y, visible: projectPhotoLocation(entry.coordinates, view, fraction).visible };
            });
            const laid = layoutPhotoGlobePins(points, { diameter: map.getContainer().clientWidth, width, size: photoGlobePinSize(width), horizon: horizon + (whole ? photoGlobePinSize(width) * 0.35 : 0), fraction, gap: whole ? photoGlobePinGap(map.getContainer().clientWidth) : undefined });
            const pins = whole ? settlePhotoGlobePins(laid, points, mapPinMemory.current, performance.now()) : laid;
            anchors.forEach((item, index) => {
              const { anchor, entry, marker } = item;
              const { x, y, opacity } = pins[index];
              const visible = opacity > 0;
              const offsetX = x - points[index].x;
              const offsetY = y - points[index].y;
              if (Math.abs(offsetX - item.offsetX) > .1 || Math.abs(offsetY - item.offsetY) > .1) {
                item.offsetX = offsetX;
                item.offsetY = offsetY;
                marker.setOffset([offsetX, offsetY]);
              }
              anchor.style.visibility = visible ? "visible" : "hidden";
              anchor.style.setProperty("--photo-globe-pin-opacity", String(opacity));
              anchor.tabIndex = visible ? 0 : -1;
              anchor.setAttribute("aria-hidden", String(!visible));
              anchor.classList.toggle("is-selected", selectedRef.current === entry.id);
              anchor.setAttribute("aria-pressed", String(selectedRef.current === entry.id));
            });
          };
          map.on("render", updatePins);
          updatePins();
          setMapReady(true);
        });
        observer = new ResizeObserver(() => {
          map.resize();
          const nextZoom = Math.log2(mapContainer.current!.clientWidth * Math.PI / 512) + zoomOffset;
          map.setMinZoom(0);
          map.setMaxZoom(5);
          map.setZoom(nextZoom);
          map.setMinZoom(nextZoom);
          map.setMaxZoom(nextZoom);
          updateHorizon();
        });
        observer.observe(mapContainer.current);
      } catch { if (!disposed) setMapFailed(true); }
    };
    void initialize();
    return () => { disposed = true; observer?.disconnect(); markers.forEach(marker => marker.remove()); mapRef.current?.remove(); mapRef.current = null; setMapReady(false); };
  }, [nearby, token, useMapbox, whole, fraction, mapboxView, zoomOffset]);

  useEffect(() => {
    const map = mapRef.current;
    if (!mapReady || !map) return;
    const background = getComputedStyle(footer.current ?? document.body).backgroundColor;
    map.setFog({ color: background, "high-color": background, "space-color": background, "horizon-blend": 0.015, "star-intensity": 0 });
  }, [resolvedTheme, mapReady]);

  const applyView = (next: GlobeView) => {
    currentView.current = next;
    setView(next);
  };
  const stopCoast = () => {
    if (coastFrame.current !== null) cancelAnimationFrame(coastFrame.current);
    coastFrame.current = null;
  };
  const scheduleView = (next: GlobeView) => {
    pendingView.current = next;
    if (pendingFrame.current !== null) return;
    pendingFrame.current = requestAnimationFrame(() => {
      pendingFrame.current = null;
      if (pendingView.current) applyView(pendingView.current);
      pendingView.current = null;
    });
  };
  const releaseGlobe = (time: number) => {
    const gesture = drag.current;
    drag.current = null;
    if (!gesture || time - gesture.time > 80 || motionReduced()) return;
    const speed = Math.hypot(gesture.velocityX, gesture.velocityY);
    if (speed < .16) return;
    const distance = Math.min(speed * 72, gesture.diameter * .08);
    const offsetX = gesture.x - gesture.originX;
    const offsetY = gesture.y - gesture.originY;
    const start = performance.now();
    const coast = (now: number) => {
      coastFrame.current = null;
      if (motionReduced()) return;
      const progress = Math.min(1, (now - start) / 240);
      const travel = distance * (1 - (1 - progress) ** 3) / speed;
      applyView(rotatePhotoGlobe(gesture.view, offsetX + gesture.velocityX * travel, offsetY + gesture.velocityY * travel, gesture.diameter));
      if (progress < 1) coastFrame.current = requestAnimationFrame(coast);
    };
    coastFrame.current = requestAnimationFrame(coast);
  };

  // The whole globe turns slowly by itself. It eases to rest while someone points at it, uses it, or has picked a place.
  const reduced = useMotionPreference();
  const held = useRef(false);
  useEffect(() => {
    const element = footer.current;
    if (!whole || reduced || !nearby || selected || !element) return;
    let frame = 0;
    let previous = 0;
    let pace = 0;
    let visible = false;
    let resume: ReturnType<typeof setTimeout> | undefined;
    const turn = (time: number) => {
      const seconds = previous ? Math.min(time - previous, 50) / 1000 : 0;
      previous = time;
      const resting = held.current || drag.current !== null || element.contains(document.activeElement);
      pace += ((resting ? 0 : 1) - pace) * (1 - Math.exp(-seconds * 3));
      if (pace > 0.01) {
        const map = mapRef.current;
        if (map && mapReady) {
          const center = map.getCenter();
          const next = driftPhotoGlobe({ longitude: center.lng, latitude: center.lat }, seconds, pace);
          currentView.current = next;
          map.jumpTo({ center: [next.longitude, next.latitude] });
        } else {
          const next = driftPhotoGlobe(currentView.current, seconds, pace);
          currentView.current = next;
          setView(next);
        }
      }
      frame = requestAnimationFrame(turn);
    };
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting === visible) return;
      visible = entry.isIntersecting;
      cancelAnimationFrame(frame);
      previous = 0;
      if (visible) frame = requestAnimationFrame(turn);
    });
    observer.observe(element);
    const hold = () => { clearTimeout(resume); held.current = true; };
    const release = (event: PointerEvent) => {
      clearTimeout(resume);
      resume = setTimeout(() => { held.current = false; }, event.pointerType === "mouse" ? 300 : 2500);
    };
    const world = element.querySelector<HTMLElement>(".photo-globe-crop");
    world?.addEventListener("pointerenter", hold);
    world?.addEventListener("pointerleave", release);
    return () => {
      cancelAnimationFrame(frame); clearTimeout(resume); observer.disconnect(); held.current = false;
      world?.removeEventListener("pointerenter", hold); world?.removeEventListener("pointerleave", release);
    };
  }, [whole, reduced, nearby, selected, mapReady]);

  const pinSize = photoGlobePinSize(viewport.width);
  const nativePoints = locations.map(entry => {
    const { x, y, visible } = projectPhotoLocation(entry.coordinates, view, fraction);
    return { x: x * viewport.diameter / 100, y: y * viewport.diameter / 100, visible };
  });
  const laidPins = layoutPhotoGlobePins(nativePoints, { ...viewport, size: pinSize, horizon: whole ? pinSize * 0.35 : 0, fraction, gap: whole ? photoGlobePinGap(viewport.diameter) : undefined });
  const nativePins = whole && viewport.diameter ? settlePhotoGlobePins(laidPins, nativePoints, nativePinMemory.current, performance.now()) : laidPins;
  const active = locations.find(entry => entry.id === selected);
  const title = active && <>{active.location}<ArrowUpRight aria-hidden="true" /></>;

  return <footer ref={footer} id="photo-globe" className={`photo-globe-footer${whole ? " photo-globe-footer--whole" : ""}`} data-renderer={useMapbox && mapReady ? "mapbox" : "native"} aria-label="Photographs around the world"
    style={{ "--photo-globe-pin-size": `${pinSize}px` } as CSSProperties}>
    <div className="photo-globe-toolbar">
      <div className="photo-globe-location-control">
        <div className="photo-globe-title-sharp" aria-live="polite" aria-atomic="true">
          {active && <div key={active.id} className="photo-globe-title-arrive">
            <Link className="photo-globe-open" to={albumHref(active.albumFolder!)} aria-label={`Open ${active.location} album`}>{title}</Link>
          </div>}
        </div>
        <div className="photo-globe-title-soft" aria-hidden="true">
          {active && <div key={active.id} className="photo-globe-title-arrive">{title}</div>}
        </div>
      </div>
      <span id="photo-globe-instructions" className="sr-only">Use arrow keys to rotate the globe. Home resets the view. Select a photograph to show its location above, then follow the location link to open its album.</span>
    </div>
    <div className="photo-globe-crop" style={{ "--photo-globe-visible-fraction": fraction } as CSSProperties}
      role="group" tabIndex={0} aria-label="Photo globe" aria-describedby="photo-globe-instructions"
      onKeyDown={event => {
        if (event.target !== event.currentTarget || !["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home"].includes(event.key)) return;
        event.preventDefault();
        stopCoast();
        if (pendingFrame.current !== null) cancelAnimationFrame(pendingFrame.current);
        pendingFrame.current = null;
        pendingView.current = null;
        const map = mapReady ? mapRef.current : null;
        const center = map?.getCenter();
        const current = center ? { longitude: center.lng, latitude: center.lat } : currentView.current;
        const next = event.key === "Home" ? map ? mapboxView : initialView : normalizeGlobeView({ longitude: current.longitude + (event.key === "ArrowLeft" ? -12 : event.key === "ArrowRight" ? 12 : 0), latitude: current.latitude + (event.key === "ArrowUp" ? 8 : event.key === "ArrowDown" ? -8 : 0) });
        applyView(next);
        map?.jumpTo({ center: [next.longitude, next.latitude] });
      }}>
      <div className="photo-globe-world" ref={mapContainer} aria-label="Satellite photo globe" />
      {!useMapbox || !mapReady ? <div className="photo-globe-world photo-globe-native"
        onPointerDown={event => {
          stopCoast();
          if (!event.isPrimary || event.button !== 0 || event.target instanceof Element && event.target.closest("button")) return;
          drag.current = {
            originX: event.clientX, originY: event.clientY, x: event.clientX, y: event.clientY,
            time: event.timeStamp, velocityX: 0, velocityY: 0,
            diameter: event.currentTarget.clientWidth, view: pendingView.current ?? currentView.current,
          };
          event.currentTarget.setPointerCapture(event.pointerId);
        }}
        onPointerMove={event => {
          const gesture = drag.current;
          if (!gesture || !event.isPrimary) return;
          const elapsed = Math.max(8, event.timeStamp - gesture.time);
          gesture.velocityX = (event.clientX - gesture.x) / elapsed;
          gesture.velocityY = (event.clientY - gesture.y) / elapsed;
          gesture.x = event.clientX;
          gesture.y = event.clientY;
          gesture.time = event.timeStamp;
          scheduleView(rotatePhotoGlobe(gesture.view, gesture.x - gesture.originX, gesture.y - gesture.originY, gesture.diameter));
        }}
        onPointerUp={event => { if (event.isPrimary) releaseGlobe(event.timeStamp); }}
        onPointerCancel={() => { drag.current = null; }} onLostPointerCapture={() => { drag.current = null; }}>
        {nearby ? <Suspense fallback={null}><NativeSatelliteGlobe view={view} fraction={fraction} /></Suspense> : null}
        <div className="photo-globe-pins">
          {nearby ? locations.map((entry, index) => {
            const { x, y, opacity } = nativePins[index];
            return <button key={entry.id} type="button" className={`photo-globe-pin${selected === entry.id ? " is-selected" : ""}`} aria-label={`Select ${entry.location}`} aria-pressed={selected === entry.id} onClick={() => { stopCoast(); setSelected(entry.id); }}
              style={{ left: x, top: y, display: opacity > 0 ? undefined : "none", "--photo-globe-pin-opacity": opacity } as CSSProperties}>
              <span className="photo-globe-pin-image" style={{ backgroundImage: `url("${entry.globeImage}")` }} />
              <span className="photo-globe-pin-name" aria-hidden="true">{entry.location}</span>
            </button>;
          }) : null}
        </div>
      </div> : null}
      {!useMapbox ? <details className="photo-globe-credit">
        <summary aria-label="Imagery credit"><Info aria-hidden="true" /></summary>
        <a href="https://svs.gsfc.nasa.gov/4439" title="NASA Scientific Visualization Studio 8K land imagery with NASA Blue Marble ocean data (Reto Stöckli / Robert Simmon; ocean source CC BY-SA 3.0). Displayed in monochrome." target="_blank" rel="noreferrer">Imagery: NASA</a>
      </details> : null}
    </div>
  </footer>;
}
