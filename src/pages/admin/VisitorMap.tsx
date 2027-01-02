import { useEffect, useRef, useState } from "react";
import type { Map as MapboxMap, ExpressionSpecification, FilterSpecification, StyleSpecification } from "mapbox-gl";
import { getMapboxToken } from "@/lib/mapboxToken";

/** Everything but Antarctica, and a strip below it for Mapbox's logo and credit. */
const TOP = 84, BOTTOM = -57, STRIP = 28;
/** The world narrows towards the poles, so Mapbox's own fit, which looks at corners, cuts it off. This one measures it. */
function fitWorld(map: MapboxMap) {
  const { clientWidth: width, clientHeight } = map.getContainer(), height = clientHeight - STRIP;
  // Squeezed to nothing for a moment, it would fit itself to a size it can't come back from.
  if (width < 3 || height < 3) return;
  const tall = () => [map.project([0, TOP]).y, map.project([0, BOTTOM]).y];
  map.jumpTo({ center: [0, 0], zoom: 0 });
  const [top, bottom] = tall();
  const across = map.project([179.9, 0]).x - map.project([-179.9, 0]).x;
  map.jumpTo({ zoom: Math.log2(Math.min((width - 2) / across, (height - 2) / (bottom - top))) });
  const [up, down] = tall();
  map.jumpTo({ center: map.unproject([width / 2, clientHeight / 2 + (up + down) / 2 - height / 2]) });
}

/** The page's ink at some strength, as one solid color, so an outline doesn't double what it overlaps. */
function inks() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1;
  const pen = canvas.getContext("2d", { willReadFrequently: true })!;
  const styles = getComputedStyle(document.documentElement);
  const color = (name: string, strength: number) => `hsl(${styles.getPropertyValue(name).trim()} / ${strength})`;
  return (strength: number) => {
    for (const fill of [color("--background", 1), color("--foreground", strength)]) { pen.fillStyle = fill; pen.fillRect(0, 0, 1, 1); }
    return `rgb(${[...pen.getImageData(0, 0, 1, 1).data.slice(0, 3)].join(", ")})`;
  };
}

/** One drawing of each country, with borders as the US draws them. */
const ONE_EACH: FilterSpecification = ["all", ["!=", ["get", "iso_3166_1"], "AQ"], ["==", ["get", "disputed"], "false"], ["any", ["==", ["get", "worldview"], "all"], ["in", "US", ["get", "worldview"]]]];

/** Only land, in the page's own grey: the more views, the stronger. An outline in the same grey keeps small places in sight. */
function mapStyle(views: Map<string, number>, ink: (strength: number) => string): StyleSpecification {
  const most = Math.max(...views.values());
  const seen = [...views].flatMap(([code, count]) => [code, ink(.4 + .6 * Math.sqrt(count / most))]);
  const color = (rest: string) => ["match", ["get", "iso_3166_1"], ...seen, rest] as unknown as ExpressionSpecification;
  const layer = { source: "countries", "source-layer": "country_boundaries", filter: ONE_EACH };
  return {
    version: 8,
    sources: { countries: { type: "vector", url: "mapbox://mapbox.country-boundaries-v1" } },
    layers: [
      { id: "land", type: "fill", ...layer, paint: { "fill-color": color(ink(.12)) } },
      { id: "edge", type: "line", ...layer, paint: { "line-color": color("transparent"), "line-width": 1 } },
    ],
  };
}

/** Where page views came from, by country. Nothing finer is kept. The list beside it says the same in words. */
export default function VisitorMap({ countries, nameOf }: { countries: { name: string; count: number }[]; nameOf: (code: string) => string }) {
  const box = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);
  const [at, setAt] = useState<string | null>(null);
  const token = getMapboxToken();
  const views = JSON.stringify(countries.map(({ name, count }) => [name, count]));

  useEffect(() => {
    if (!token || !box.current) return;
    let gone = false, remove = () => {};
    const draw = async () => {
      const [{ default: mapbox }] = await Promise.all([import("mapbox-gl"), import("mapbox-gl/dist/mapbox-gl.css")]);
      if (gone || !box.current) return;
      if (!mapbox.supported()) { setFailed(true); return; }
      const counts = new Map<string, number>(JSON.parse(views));
      const map = new mapbox.Map({
        container: box.current, accessToken: token, style: mapStyle(counts, inks()), projection: "equalEarth", minZoom: -2,
        renderWorldCopies: false, fadeDuration: 0, attributionControl: false,
        scrollZoom: false, boxZoom: false, doubleClickZoom: false, dragPan: false, dragRotate: false, touchZoomRotate: false, touchPitch: false, keyboard: false,
      });
      remove = () => map.remove();
      map.addControl(new mapbox.AttributionControl({ compact: false, customAttribution: '<a href="https://www.mapbox.com/about/maps/" target="_blank" rel="noreferrer">© Mapbox</a>' }), "bottom-right");
      map.getCanvas().tabIndex = -1;
      map.on("error", () => { if (!gone && !map.loaded()) setFailed(true); });
      map.once("style.load", () => fitWorld(map));
      map.on("resize", () => { if (map.isStyleLoaded()) fitWorld(map); });
      map.on(matchMedia("(hover: hover)").matches ? "mousemove" : "click", ({ point }) => {
        if (!map.getLayer("land")) return;
        const { x, y } = point;
        // What is right there, or else a small place close by, like Singapore.
        const codes = (area: [number, number] | [[number, number], [number, number]]) => map.queryRenderedFeatures(area, { layers: ["land"] }).map(({ properties }) => String(properties?.iso_3166_1)).find(code => counts.has(code));
        setAt(codes([x, y]) ?? codes([[x - 8, y - 8], [x + 8, y + 8]]) ?? null);
      });
      map.on("mouseout", () => setAt(null));
    };
    draw().catch(() => { if (!gone) setFailed(true); });
    return () => { gone = true; remove(); };
  }, [token, views]);

  if (!token || failed || !countries.length) return null;
  const shown = countries.find(({ name }) => name === at);
  return <figure className="admin-map">
    <figcaption><h2>Where they are</h2><p>{shown ? `${nameOf(shown.name)}: ${shown.count.toLocaleString()}` : ""}</p></figcaption>
    <div ref={box} aria-hidden="true" />
  </figure>;
}
