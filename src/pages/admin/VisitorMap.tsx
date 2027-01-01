import { useEffect, useRef, useState } from "react";
import type { ExpressionSpecification, FilterSpecification, StyleSpecification } from "mapbox-gl";
import { getMapboxToken } from "@/lib/mapboxToken";

const WORLD: [[number, number], [number, number]] = [[-128, -48], [152, 68]];
/** One drawing of each country, with borders as the US draws them. */
const ONE_EACH: FilterSpecification = ["all", ["==", ["get", "disputed"], "false"], ["any", ["==", ["get", "worldview"], "all"], ["in", "US", ["get", "worldview"]]]];

/** Only land, in the page's own grey: the more views, the stronger. An outline in the same grey keeps small places in sight. */
function mapStyle(views: Map<string, number>, ink: string): StyleSpecification {
  const most = Math.max(...views.values());
  const shade = (count: number) => `hsl(${ink} / ${(.4 + .6 * Math.sqrt(count / most)).toFixed(2)})`;
  const seen = [...views].flatMap(([code, count]) => [code, shade(count)]);
  const color = (rest: string) => ["match", ["get", "iso_3166_1"], ...seen, rest] as unknown as ExpressionSpecification;
  const layer = { source: "countries", "source-layer": "country_boundaries", filter: ONE_EACH };
  return {
    version: 8,
    sources: { countries: { type: "vector", url: "mapbox://mapbox.country-boundaries-v1" } },
    layers: [
      { id: "land", type: "fill", ...layer, paint: { "fill-color": color(`hsl(${ink} / .12)`) } },
      { id: "edge", type: "line", ...layer, paint: { "line-color": color("transparent"), "line-width": 1.5 } },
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
      // Mapbox reads the older way of writing a color.
      const ink = getComputedStyle(document.documentElement).getPropertyValue("--foreground").trim();
      const style = JSON.parse(JSON.stringify(mapStyle(counts, ink)).replace(/hsl\(([^/)]+) \/ ([\d.]+)\)/g, (_, tone: string, strength: string) => `hsla(${tone.trim().split(/\s+/).join(", ")}, ${strength})`)) as StyleSpecification;
      const fit = { padding: 0, animate: false };
      const map = new mapbox.Map({
        container: box.current, accessToken: token, style, projection: "equalEarth", bounds: WORLD, fitBoundsOptions: fit, minZoom: -2,
        renderWorldCopies: false, fadeDuration: 0, attributionControl: false,
        scrollZoom: false, boxZoom: false, doubleClickZoom: false, dragPan: false, dragRotate: false, touchZoomRotate: false, touchPitch: false, keyboard: false,
      });
      remove = () => map.remove();
      map.addControl(new mapbox.AttributionControl({ compact: true }), "bottom-right");
      map.getCanvas().tabIndex = -1;
      map.on("error", () => { if (!gone && !map.loaded()) setFailed(true); });
      map.on("resize", () => map.fitBounds(WORLD, fit));
      map.on(matchMedia("(hover: hover)").matches ? "mousemove" : "click", ({ point }) => {
        if (!map.getLayer("land")) return;
        const code = map.queryRenderedFeatures(point, { layers: ["land"] })[0]?.properties?.iso_3166_1;
        setAt(counts.has(code) ? code : null);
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
