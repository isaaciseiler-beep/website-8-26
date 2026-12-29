const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(high, value));
const smooth = (value: number) => { const t = clamp(value, 0, 1); return t * t * (3 - 2 * t); };

/** How many sleeves stand behind the front one before they fade out. */
const DEPTH = 11;

export const crateStop = (position: number, count: number) => clamp(Math.round(position), 0, count - 1);

/** Closes the same share of the distance every second, whatever the frame rate. */
export const crateEase = (from: number, to: number, seconds: number, speed: number) => {
  const next = from + (to - from) * (1 - Math.exp(-seconds * speed));
  return Math.abs(to - next) < 0.002 ? to : next;
};

/** Where a sleeve stands, `distance` places behind the front. Lengths assume a sleeve 400 units wide. */
export function sleevePose(distance: number) {
  if (distance < 0) {
    // It falls toward you until it is edge-on, then it is gone.
    const fall = smooth(-distance);
    return { visible: distance > -0.99, opacity: 1, y: -26 * (1 - fall), z: fall * 46, tilt: 3 - 76 * fall };
  }
  const front = smooth(1 - distance);
  return { visible: distance < DEPTH, opacity: clamp((DEPTH - distance) / 2, 0, 1), y: -26 * front, z: -distance * 74 - 50 * smooth(distance), tilt: 7 - 4 * front };
}
