/** The Page not found page: photos cut to the shape of a mouse pointer, all turning to face the visitor's own.
 * The numbers are the photos' places in public/photo-strip, and their squares are in public/pointers. */
const PHOTOS = ['06', '31', '08', '39', '12', '29', '43', '07', '22', '41', '13', '25', '38', '03', '17', '32', '28', '33', '30', '20', '10', '16', '15', '26', '02', '21', '37', '19', '11', '23', '24', '01', '36', '34', '05'];

type Point = { x: number; y: number };
/** The outline, pointing up, as shares of its height: the tip, the right wing, the notch and the left wing. */
const OUTLINE: [number, number][] = [[0, -.5], [.4, .42], [0, .22], [-.4, .42]];
/** How far a photo reaches past its outline, so no turn shows an edge. */
const REACH = 1.2;
/** Far pointers answer later, so a turn spreads outward. In ms per pixel, and at most. */
const LATE = .26, LATEST = 260;
const PULL = 150, DRAG = 19;
/** The site's loading block (picture-loading.css): nothing for 200ms, then a slow pulse. */
const QUIET = 200, FADE = 200, PULSE = 2000;
/** After a finger lifts, the pointers wait this long and then wander again. */
const RESUME = 1800;
/** The site card's cover (public/project-images/site-card.jpg) is the same pointers at rest: five by three, all facing one point.
 * Shares of the picture's height, from its middle. scripts/make-pointer-cover.mjs draws the file from these, so the live ones start exactly on top of it. */
const COVER = { shape: 1.5, size: .212, across: .258, down: .226, corner: .04, faces: { x: .246, y: -.02 }, photos: ['22', '41', '13', '25', '38', '32', '28', '33', '30', '20', '15', '26', '02', '21', '37'] };

const between = (value: number, low: number, high: number) => Math.max(low, Math.min(high, value));
const turn = (angle: number) => Math.atan2(Math.sin(angle), Math.cos(angle));

/** As close to square as the space allows, and never the same photo twice. */
export function pointerGrid(width: number, height: number) {
  let best = { columns: 1, rows: 1, score: Infinity };
  for (let columns = 2; columns <= 9; columns++) for (let rows = 1; rows <= 9; rows++) {
    if (columns * rows > PHOTOS.length) continue;
    const cell = Math.min(width / columns, height / rows);
    // Around 150px each, or as many as a phone can hold at 80.
    const score = Math.abs(Math.log((width / columns) / (height / rows))) * 3 + Math.abs(Math.log(cell / between(width / 5, 84, 150)));
    if (score < best.score) best = { columns, rows, score };
  }
  const { columns, rows } = best;
  const size = Math.min(width / columns, height / rows) * .94;
  // The outer ones reach the edges of the space, like everything else on the site.
  const along = (index: number, count: number, length: number) => count === 1 ? length / 2 : size / 2 + index * (length - size) / (count - 1);
  return { size, spots: Array.from({ length: columns * rows }, (_, index) => ({ x: along(index % columns, columns, width), y: along(Math.floor(index / columns), rows, height) })) };
}

/** The cover's pointers in a frame that crops the picture to fill it, as `object-fit: cover` does. */
export function coverGrid(width: number, height: number) {
  const tall = Math.max(height, width / COVER.shape), middle = { x: width / 2, y: height / 2 };
  return {
    size: COVER.size * tall,
    spots: COVER.photos.map((_, index) => ({ x: middle.x + (index % 5 - 2) * COVER.across * tall, y: middle.y + (Math.floor(index / 5) - 1) * COVER.down * tall })),
    faces: { x: middle.x + COVER.faces.x * tall, y: middle.y + COVER.faces.y * tall },
  };
}

function outline(size: number, corner: number) {
  const path = new Path2D(), points = OUTLINE.map(([x, y]) => [x * size, y * size]);
  const [ax, ay] = points[0], [bx, by] = points[1];
  path.moveTo((ax + bx) / 2, (ay + by) / 2);
  for (let index = 1; index <= points.length; index++) {
    const [x, y] = points[index % points.length], [nx, ny] = points[(index + 1) % points.length];
    path.arcTo(x, y, nx, ny, corner);
  }
  path.closePath();
  return path;
}

/** `cover` lays them over the site card's still cover. They wait for every photo, take over from the picture where it stands
 * (`data-live`), and keep that pose until there is a mouse to face. Without a mouse they look around by themselves. */
export function startPointers(canvas: HTMLCanvasElement, still: boolean, cover = false) {
  const pen = canvas.getContext('2d');
  if (!pen) return () => {};
  const started = performance.now();
  const target: Point = { x: 0, y: 0 };
  let width = 0, height = 0, size = 0, shape = new Path2D(), frame = 0, last = started, held = false, resume = 0, seen = true, live = !cover;
  /** Where the visitor's pointer is in the window, so they keep facing it while the page scrolls under it. */
  let mouse: Point | null = null;
  const waits = cover && window.matchMedia('(hover: hover)').matches;
  const trail: (Point & { time: number })[] = [];
  let pointers: (Point & { photo: number; angle: number; speed: number })[] = [];
  const photos: { image: HTMLImageElement; ready: number }[] = [];
  const wake = () => { if (!frame) { last = performance.now(); frame = requestAnimationFrame(draw); } };

  const photoAt = (index: number) => photos[index] ??= (() => {
    const photo = { image: new Image(), ready: Infinity };
    photo.image.src = `/pointers/${(cover ? COVER.photos : PHOTOS)[index]}.webp`;
    photo.image.decode().then(() => { photo.ready = performance.now(); wake(); }, () => {});
    return photo;
  })();

  const measure = () => {
    const box = canvas.getBoundingClientRect(), density = Math.min(window.devicePixelRatio || 1, 2);
    // Layout size: the page may be fading or sliding.
    width = canvas.clientWidth; height = canvas.clientHeight;
    if (!width || !height || !box.width) return;
    canvas.width = Math.round(width * density); canvas.height = Math.round(height * density);
    pen.setTransform(density, 0, 0, density, 0, 0);
    const grid = cover ? coverGrid(width, height) : { ...pointerGrid(width, height), faces: { x: width * .62, y: height * .4 } };
    if (!held) Object.assign(target, grid.faces);
    size = grid.size;
    const corner = parseFloat(getComputedStyle(canvas).borderTopLeftRadius) || 0;
    // The site's own corners, a little tighter where the pointers are small.
    shape = outline(size, cover ? size * COVER.corner : Math.min(corner, size * .06));
    pointers = grid.spots.map((spot, photo) => ({ ...spot, photo, angle: pointers[photo]?.angle ?? Math.atan2(grid.faces.y - spot.y, grid.faces.x - spot.x) + Math.PI / 2, speed: 0 }));
    wake();
  };

  /** Where the visitor's pointer was at a time just gone. */
  const wasAt = (time: number): Point => {
    let index = trail.length - 1;
    while (index > 0 && trail[index].time > time) index--;
    const from = trail[index], to = trail[index + 1];
    if (!to) return from;
    const share = between((time - from.time) / (to.time - from.time), 0, 1);
    return { x: from.x + (to.x - from.x) * share, y: from.y + (to.y - from.y) * share };
  };

  const aimAt = ({ x, y }: Point) => {
    const box = canvas.getBoundingClientRect();
    target.x = x - box.left; target.y = y - box.top;
  };

  function draw(now: number) {
    frame = 0;
    if (!seen) return;
    if (!live) {
      if (pointers.map(({ photo }) => photoAt(photo)).some(({ ready }) => ready === Infinity)) return;
      live = true;
      canvas.dataset.live = '';
    }
    if (mouse) aimAt(mouse);
    const passed = between(now - last, 0, 64);
    last = now;
    if (resume && now > resume) { held = false; resume = 0; }
    const wandering = !held && !still && !waits;
    if (wandering) {
      const share = 1 - Math.exp(-passed / 500), time = now / 2600;
      target.x += (width * (.5 + .34 * Math.cos(time)) - target.x) * share;
      target.y += (height * (.5 + .32 * Math.sin(time * 1.4)) - target.y) * share;
    }
    trail.push({ ...target, time: now });
    while (trail.length > 2 && trail[1].time < now - LATEST * 2) trail.shift();
    let moving = wandering || Boolean(resume) || trail[0].x !== target.x || trail[0].y !== target.y;
    const steps = Math.max(1, Math.ceil(passed / 8)), step = passed / 1000 / steps;
    const block = `hsl(${getComputedStyle(canvas).getPropertyValue('--skeleton')})`;
    pen.clearRect(0, 0, width, height);
    for (const pointer of pointers) {
      const away = Math.hypot(target.x - pointer.x, target.y - pointer.y);
      const at = still ? target : wasAt(now - Math.min(LATEST, away * LATE));
      const aim = Math.atan2(at.y - pointer.y, at.x - pointer.x) + Math.PI / 2;
      // Right under the visitor's pointer there is no way to face, so it holds instead of spinning.
      const near = between(Math.hypot(at.x - pointer.x, at.y - pointer.y) / (size * .3), 0, 1), grip = near * near * (3 - 2 * near);
      if (still) { if (near > .1) pointer.angle = aim; }
      else for (let count = 0; count < steps; count++) {
        pointer.speed += (turn(aim - pointer.angle) * PULL * grip - pointer.speed * DRAG) * step;
        pointer.angle += pointer.speed * step;
      }
      if (Math.abs(pointer.speed) > .002 || (!still && grip > .02 && Math.abs(turn(aim - pointer.angle)) > .002)) moving = true;

      const { image, ready } = photoAt(pointer.photo), shown = still || cover ? +(now >= ready) : between((now - ready) / FADE, 0, 1);
      if (shown < 1) moving = true;
      pen.save();
      pen.translate(pointer.x, pointer.y);
      pen.rotate(pointer.angle);
      const waited = Math.min(now, ready) - started - QUIET;
      if (shown < 1 && waited > 0) {
        const pulse = still ? 1 : .75 + .25 * Math.cos((now - started - QUIET - FADE - pointer.photo * 40) / PULSE * Math.PI * 2);
        pen.globalAlpha = between(waited / FADE, 0, 1) * pulse;
        pen.fillStyle = block;
        pen.fill(shape);
      }
      if (shown > 0) {
        pen.globalAlpha = shown;
        pen.clip(shape);
        // Only the outline turns. The photo stays upright.
        pen.rotate(-pointer.angle);
        pen.drawImage(image, -size * REACH / 2, -size * REACH / 2, size * REACH, size * REACH);
      }
      pen.restore();
    }
    if (moving) frame = requestAnimationFrame(draw);
  }

  const follow = (event: PointerEvent) => {
    const touch = event.pointerType !== 'mouse';
    if (touch && event.type === 'pointermove' && !event.buttons) return;
    const at = { x: event.clientX, y: event.clientY };
    mouse = touch ? null : at;
    aimAt(at);
    held = true; resume = 0;
    wake();
  };
  const scrolled = () => { if (mouse) wake(); };
  const release = (event: PointerEvent) => { if (event.pointerType !== 'mouse') { resume = performance.now() + RESUME; wake(); } };
  // The whole window, so they keep facing a pointer that is over the chat or the menu.
  window.addEventListener('pointermove', follow, { passive: true });
  window.addEventListener('pointerdown', follow, { passive: true });
  window.addEventListener('pointerup', release);
  window.addEventListener('pointercancel', release);
  window.addEventListener('scroll', scrolled, { passive: true });
  // Off screen they rest.
  const sight = new IntersectionObserver(entries => { seen = entries[entries.length - 1].isIntersecting; if (seen) wake(); });
  sight.observe(canvas);
  const sized = new ResizeObserver(measure);
  sized.observe(canvas);
  measure();
  return () => {
    cancelAnimationFrame(frame);
    // Nothing that arrives later may start it again.
    pointers = [];
    frame = -1;
    sized.disconnect();
    sight.disconnect();
    window.removeEventListener('scroll', scrolled);
    if (cover) delete canvas.dataset.live;
    window.removeEventListener('pointermove', follow);
    window.removeEventListener('pointerdown', follow);
    window.removeEventListener('pointerup', release);
    window.removeEventListener('pointercancel', release);
  };
}
