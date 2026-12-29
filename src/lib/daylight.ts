const SEATTLE = { latitude: 47.6062, longitude: -122.3321 };
const rad = Math.PI / 180;

/** How high the sun stands over Seattle, in degrees. Below zero, it has set. */
export function seattleSun(date: Date) {
  // Days since noon on January 1, 2000 UTC. An instant is the same everywhere, so clocks and time zones never matter.
  const days = date.getTime() / 86_400_000 - 10957.5;
  const anomaly = (357.529 + 0.98560028 * days) * rad;
  const mean = 280.459 + 0.98564736 * days;
  const ecliptic = (mean + 1.915 * Math.sin(anomaly) + 0.02 * Math.sin(2 * anomaly)) * rad;
  const tilt = (23.439 - 0.00000036 * days) * rad;
  const ascension = Math.atan2(Math.cos(tilt) * Math.sin(ecliptic), Math.cos(ecliptic));
  const declination = Math.asin(Math.sin(tilt) * Math.sin(ecliptic));
  const hour = (280.46061837 + 360.98564736629 * days + SEATTLE.longitude) * rad - ascension;
  const latitude = SEATTLE.latitude * rad;
  return Math.asin(Math.sin(latitude) * Math.sin(declination) + Math.cos(latitude) * Math.cos(declination) * Math.cos(hour)) / rad;
}

/** 0 in Seattle's daytime, 1 at night, and a slow change between them around sunrise and sunset. */
export function seattleNight(date: Date) {
  const t = Math.max(0, Math.min(1, (5 - seattleSun(date)) / 12));
  return t * t * (3 - 2 * t);
}
