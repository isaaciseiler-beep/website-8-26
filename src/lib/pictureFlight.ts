/** A photograph grows from its place in an album into the full view, and goes back the same way. Everything that changes with it,
 * the dimming and the buttons, runs on the same clock, and only position, size and opacity change. */
type Box = { left: number; top: number; width: number; height: number };

const FULL_MS = 460;
const FADE_MS = 160;
const STEPS = 32;

/** A path from one place to another that keeps the speed it starts with, and starts and stops gently. All in shares of the way. */
export function course(from: number, speed: number, to: number) {
  const d = to - from;
  const [c3, c4, c5] = [10 * d - 6 * speed, -15 * d + 8 * speed, 6 * d - 3 * speed];
  return {
    at: (s: number) => from + speed * s + c3 * s ** 3 + c4 * s ** 4 + c5 * s ** 5,
    speedAt: (s: number) => speed + 3 * c3 * s ** 2 + 4 * c4 * s ** 3 + 5 * c5 * s ** 4,
  };
}

/** Where a tile draws its photograph. A vertical one is shown whole, in the middle of the tile. */
function drawn(tile: HTMLElement): Box {
  const { left, top, width, height } = tile.getBoundingClientRect();
  const image = tile.querySelector<HTMLImageElement>("img[data-tall]");
  if (!image?.naturalHeight) return { left, top, width, height };
  const narrow = height * image.naturalWidth / image.naturalHeight;
  return { left: left + (width - narrow) / 2, top, width: narrow, height };
}

const mix = (a: number, b: number, share: number) => a + (b - a) * share;

type Parts = { photo: HTMLElement | null; tile: HTMLElement | null; dims: HTMLElement[]; still: boolean; ready?: Promise<unknown> };

export function createFlight() {
  /** How open it is: 0 in the album, 1 in full view. */
  let open = 0;
  let run: { path: ReturnType<typeof course>; ms: number; clock: Animation; all: Animation[] } | null = null;
  let home: Box | null = null;
  let full: Box | null = null;
  /** Where the page itself lays the photograph out in full view. */
  let base: Box | null = null;
  let hidden: HTMLElement | null = null;
  let unfollow = () => {};

  /** The tile's photograph is the one that is flying, so its place stays empty meanwhile. */
  const hide = (tile: HTMLElement | null) => {
    if (hidden === tile) return;
    if (hidden) hidden.style.opacity = "";
    hidden = tile;
    if (tile) tile.style.opacity = "0";
  };
  const drop = () => { unfollow(); run?.all.forEach(each => { each.onfinish = null; each.cancel(); }); run = null; };

  /** Heads for full view (1) or the album (0), from wherever it is now and at the speed it has. */
  const go = (to: 0 | 1, { photo, tile, dims, still, ready }: Parts, done: () => void) => {
    const moving = run;
    let speed = 0;
    if (moving) {
      const share = Math.min(1, Number(moving.clock.currentTime ?? 0) / moving.ms);
      open = moving.path.at(share);
      speed = moving.path.speedAt(share) / moving.ms;
    }
    const flies = !still && photo && tile;
    if (flies && !moving) {
      home = drawn(tile);
      // On a phone the photograph may have been pulled down first, so it leaves from there.
      full = photo.getBoundingClientRect();
      const pulled = photo.closest<HTMLElement>(".photo-track");
      if (pulled) { pulled.style.transition = "none"; pulled.style.transform = ""; }
    }
    const dimmed = dims.map(each => moving ? 1 : Number(getComputedStyle(each).opacity));
    if (flies && !moving) base = photo.getBoundingClientRect();
    drop();
    const away = Math.abs(to - open);
    if (!dims[0]?.animate || !away) { open = to; if (!to) hide(null); done(); return; }
    const ms = still ? FADE_MS : Math.max(260, FULL_MS * (.4 + .6 * away));
    const path = course(open, speed * ms, to);
    const shares = Array.from({ length: STEPS + 1 }, (_, step) => path.at(step / STEPS));
    const timing = { duration: ms, fill: "both" as const };
    const all = dims.map((each, index) => each.animate(shares.map(share => ({ opacity: Math.max(0, Math.min(1, share)) * dimmed[index] })), timing));
    if (photo && !flies) all.push(photo.animate(shares.map(share => ({ opacity: Math.max(0, Math.min(1, share)) })), timing));
    if (flies && home && full && base) {
      const [a, b, at] = [home, full, base];
      hide(tile);
      photo.style.transformOrigin = "0 0";
      all.push(photo.animate(shares.map(share => ({
        transform: `translate(${mix(a.left, b.left, share) - at.left}px, ${mix(a.top, b.top, share) - at.top}px) scale(${mix(a.width, b.width, share) / at.width}, ${mix(a.height, b.height, share) / at.height})`,
      })), timing));
      // Only the first and last photographs in an album have rounded corners. They square off on the way.
      const corners = getComputedStyle(tile);
      const round = (["borderTopLeftRadius", "borderTopRightRadius", "borderBottomRightRadius", "borderBottomLeftRadius"] as const)
        .map(corner => [corner, parseFloat(corners[corner]) || 0] as const).filter(([, radius]) => radius);
      if (round.length) all.push(photo.animate(shares.map(share => Object.fromEntries(round.map(([corner, radius]) =>
        [corner, `${Math.max(0, radius * (1 - share)) * at.width / mix(a.width, b.width, share)}px`]))), timing));
      // The page can still be scrolled on the way back, and the photograph goes with its place.
      if (!to) {
        const start = window.scrollY;
        const follow = () => { photo.style.translate = `0 ${start - window.scrollY}px`; };
        window.addEventListener("scroll", follow, { passive: true });
        unfollow = () => { window.removeEventListener("scroll", follow); photo.style.translate = ""; unfollow = () => {}; };
      }
    }
    const mine = run = { path, ms, clock: all[0], all };
    // It waits in its place in the album until there is a sharp photograph to move.
    if (ready) {
      all.forEach(each => each.pause());
      void ready.then(() => { if (run === mine) all.forEach(each => each.play()); });
    }
    all[0].onfinish = () => {
      open = to;
      if (to) drop();
      else hide(null);
      done();
    };
  };
  return {
    go,
    /** Another photograph is on show, so its place is the empty one. */
    show: (tile: HTMLElement | null) => { if (hidden) hide(tile); },
    end: () => { drop(); hide(null); },
  };
}
