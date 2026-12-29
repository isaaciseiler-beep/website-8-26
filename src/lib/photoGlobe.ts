/** Orthographic coordinates shared by the satellite globe and its accessible album pins. */
export type GlobeView = { longitude: number; latitude: number };
export const PHOTO_GLOBE_INITIAL_VIEW: GlobeView = { longitude: 106, latitude: -10 };
/** Mapbox draws in perspective, so its horizon hides more. Tilt it further to keep Mongolia in view. */
export const PHOTO_GLOBE_MAPBOX_VIEW: GlobeView = { longitude: 106, latitude: -7 };
export const PHOTO_GLOBE_VISIBLE_FRACTION = 0.4;
/** Shown whole, the globe faces Asia, where most of the albums are. */
export const PHOTO_GLOBE_WHOLE_VIEW: GlobeView = { longitude: 104, latitude: 22 };
const radians = Math.PI / 180;

export function normalizeGlobeView(view: GlobeView): GlobeView {
  return { longitude: ((view.longitude + 180) % 360 + 360) % 360 - 180, latitude: Math.max(-80, Math.min(80, view.latitude)) };
}

/** Dragging one globe diameter rotates the same half turn at every viewport size. */
export function rotatePhotoGlobe(view: GlobeView, x: number, y: number, diameter: number): GlobeView {
  const sensitivity = 180 / Math.max(1, diameter);
  return normalizeGlobeView({ longitude: view.longitude - x * sensitivity, latitude: view.latitude + y * sensitivity });
}

export function projectPhotoLocation(coordinates: [number, number], view: GlobeView, fraction = PHOTO_GLOBE_VISIBLE_FRACTION) {
  const longitude = (coordinates[0] - view.longitude) * radians;
  const latitude = coordinates[1] * radians;
  const centerLatitude = view.latitude * radians;
  const x = Math.cos(latitude) * Math.sin(longitude);
  const y = Math.cos(centerLatitude) * Math.sin(latitude) - Math.sin(centerLatitude) * Math.cos(latitude) * Math.cos(longitude);
  const z = Math.sin(centerLatitude) * Math.sin(latitude) + Math.cos(centerLatitude) * Math.cos(latitude) * Math.cos(longitude);
  return { x: (x + 1) * 50, y: (1 - y) * 50, visible: z > 0.08 && y > 1 - fraction * 2 };
}

/** Photos grow with the footer, from an easy tap on phones to a clear picture on desktop. */
export const photoGlobePinSize = (width: number) => Math.round(Math.max(48, Math.min(72, width * 0.05)));

/** Fade the photo while its full hit area still fits in the crop. */
export function photoGlobePinOpacity(x: number, y: number, diameter: number, width: number, size = 44, fraction = PHOTO_GLOBE_VISIBLE_FRACTION) {
  const screenX = x + (width - diameter) / 2;
  const clearance = Math.min(screenX, width - screenX, y, diameter * fraction - y) - size / 2;
  return Math.max(0, Math.min(1, clearance / 16));
}

/** A photo with close neighbors is drawn smaller. Its size depends only on the places, so turning the globe never changes it. */
export function photoGlobePinSizes(places: [number, number][], diameter: number, size: number) {
  const points = places.map(([longitude, latitude]) => {
    const [x, y] = [longitude * radians, latitude * radians];
    return [Math.cos(y) * Math.cos(x), Math.cos(y) * Math.sin(x), Math.sin(y)];
  });
  return points.map((point, index) => {
    const nearest = Math.min(...points.filter((_, other) => other !== index).map(other => Math.hypot(...point.map((value, axis) => value - other[axis])))) * diameter / 2;
    return Math.round(Math.max(size * 0.62, Math.min(size, nearest)));
  });
}

/** One slow turn every two minutes, the way the Earth goes. */
export const driftPhotoGlobe = (view: GlobeView, seconds: number, pace = 1): GlobeView => normalizeGlobeView({ ...view, longitude: view.longitude - 3 * seconds * pace });

export type GlobePin = { x: number; y: number; opacity: number };

/** On the whole globe a photo stands on a short stem, whose foot marks its place. */
export const photoGlobeStemSize = (width: number) => (width < 500 ? 28 : 34);

/** Every photo stays on its real place. It only fades, before it would hang over the rim. */
export function layoutPhotoGlobePins(points: { x: number; y: number; visible: boolean }[], { diameter, width, sizes, horizon = 0, fraction }: { diameter: number; width: number; sizes: number[]; horizon?: number; fraction?: number }): GlobePin[] {
  const center = diameter / 2;
  return points.map(({ x, y, visible }, index) => {
    const size = sizes[index];
    const rim = center - horizon - Math.hypot(x - center, y - center);
    const rimOpacity = Math.max(0, Math.min(1, (rim - size * 0.15) / (size * 0.3)));
    return { x, y, opacity: visible ? rimOpacity * photoGlobePinOpacity(x, y, diameter, width, size, fraction) : 0 };
  });
}

export function globeViewForLocation(coordinates: [number, number]): GlobeView {
  return normalizeGlobeView({ longitude: coordinates[0], latitude: coordinates[1] - 38 });
}

export type GlobeRasterPlan = { width: number; height: number; textureWidth: 2048 | 4096 | 8192; texturePath: string };

/** Match photographic detail to actual device pixels, within this GPU's resource limits. */
export function photoGlobeRasterPlan(diameter: number, pixelRatio: number, maxTexture: number, maxFramebuffer: number, limitedMemory = false, saveData = false, fraction = PHOTO_GLOBE_VISIBLE_FRACTION): GlobeRasterPlan {
  const width = Math.max(1, Math.min(4096, maxFramebuffer, Math.ceil(diameter * Math.max(1, pixelRatio))));
  const desiredTexture = Math.PI * width;
  const textureWidth = !saveData && !limitedMemory && maxTexture >= 8192 && desiredTexture > 4096 ? 8192 : !saveData && maxTexture >= 4096 && desiredTexture > 2048 ? 4096 : 2048;
  return { width, height: Math.max(1, Math.ceil(width * fraction)), textureWidth, texturePath: `/images/globe/nasa-satellite-${textureWidth / 1024}k.jpg` };
}
