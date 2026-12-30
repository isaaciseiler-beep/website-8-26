/** Eases every theme color from one appearance to the other. Only colors change: nothing fades, reloads or moves, so photographs stay solid throughout.
 * View transitions are not used, because some browsers drop the old page's picture and the whole site blinks. */
const FADE_MS = 400;
const ease = (t: number) => (1 - Math.cos(Math.PI * t)) / 2;
const NUMBER = /-?\d*\.?\d+/g;
const TRIPLET = /^(-?[\d.]+) ([\d.]+)% ([\d.]+)%$/;

/** A value part of the way between two. Values that don't match in shape have nothing between them, so the new one is used. */
export function between(from: string, to: string, t: number) {
  const a = from.match(TRIPLET), b = to.match(TRIPLET);
  if (a && b) {
    // A gray has no hue of its own, so it borrows the other color's and no tint appears on the way.
    const hue = +a[2] === 0 ? +b[1] : +b[2] === 0 ? +a[1] : +a[1] + (+b[1] - +a[1]) * t;
    const mix = (index: number) => (+a[index] + (+b[index] - +a[index]) * t).toFixed(2);
    return `${hue} ${mix(2)}% ${mix(3)}%`;
  }
  const starts = from.match(NUMBER) ?? [];
  if (!starts.length || from.replace(NUMBER, "#") !== to.replace(NUMBER, "#")) return to;
  let index = 0;
  return to.replace(NUMBER, end => { const start = +starts[index++]; return String(+(start + (+end - start) * t).toFixed(3)); });
}

let names: string[] | null = null;
/** Every variable the dark appearance sets on the page itself. */
function themeVariables() {
  if (names) return names;
  const found = new Set<string>();
  const read = (rules: CSSRuleList) => {
    for (const rule of rules) {
      if (rule instanceof CSSStyleRule && rule.selectorText.split(",").some(selector => selector.trim() === ".dark")) for (const name of rule.style) { if (name.startsWith("--")) found.add(name); }
      const inner = (rule as CSSGroupingRule).cssRules;
      if (inner?.length) read(inner);
    }
  };
  // A stylesheet from another site can't be read, and has none of these.
  for (const sheet of document.styleSheets) try { read(sheet.cssRules); } catch { /* not ours */ }
  return names = [...found];
}

let running = 0;
/** Makes the change, then eases to it from whatever colors are on screen, even halfway through an earlier change. */
export function fadeTheme(change: () => void) {
  const root = document.documentElement;
  const computed = getComputedStyle(root);
  const read = () => themeVariables().map(name => computed.getPropertyValue(name).trim());
  const from = read();
  cancelAnimationFrame(running);
  themeVariables().forEach(name => root.style.removeProperty(name));
  change();
  const to = read();
  const moving = themeVariables().map((name, index) => ({ name, from: from[index], to: to[index] })).filter(value => value.from !== value.to);
  const paint = (t: number) => moving.forEach(value => root.style.setProperty(value.name, between(value.from, value.to, t)));
  // Colors with transitions of their own would trail behind the rest.
  root.toggleAttribute("data-theme-fading", true);
  paint(0);
  let start: number | undefined;
  const step = (now: number) => {
    start ??= now;
    const t = Math.min(1, (now - start) / FADE_MS);
    if (t < 1) { paint(ease(t)); running = requestAnimationFrame(step); return; }
    moving.forEach(value => root.style.removeProperty(value.name));
    running = requestAnimationFrame(() => root.removeAttribute("data-theme-fading"));
  };
  running = requestAnimationFrame(step);
}
