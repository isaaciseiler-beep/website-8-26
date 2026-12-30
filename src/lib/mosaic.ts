/** The portrait as tiles. They are large where the photo is calm and small where it is detailed, and near the pointer each splits into four, again and again, until the photo itself shows. */

export const PHOTO = { src: "/images/about-street.jpg", width: 1024, height: 768, /** The middle of the face, which every crop keeps. */ face: { x: 545, y: 505 } };

/** How many times a tile can split. The finest is about as fine as the photo itself, so it never looks soft. */
const DEPTH = 6;
/** The largest tiles are about this wide on screen. */
const TILE = 124;
/** Resting tiles stop splitting here, counted in splits. */
const REST_DEPTH = 4;
/** The pointer's reach, as a part of the picture's shorter side. */
const REACH = .27;
/** How quickly tiles open for the pointer, and how slowly they gather again. */
const OPEN = 6, CLOSE = 1.35, FOLLOW = 9;
const FIELD = 4;

/** The largest part of the photo with the frame's shape that keeps the face in view. */
export function cropFor(aspect: number, { width, height, face } = PHOTO) {
  const w = Math.min(width, height * aspect), h = Math.min(height, width / aspect);
  const within = (value: number, most: number) => Math.max(0, Math.min(most, value));
  return { x: within(face.x - w / 2, width - w), y: within(face.y - h * .6, height - h), w, h };
}

const VERTEX = `#version 300 es
in vec2 at; void main() { gl_Position = vec4(at, 0., 1.); }`;
// Walks down from the largest tile to the one this pixel is in. Every split is a blend, so nothing ever jumps.
const FRAGMENT = `#version 300 es
precision highp float; precision highp sampler2D;
uniform sampler2D tiles, field; uniform vec2 size, grid; uniform float ratio;
out vec4 color;
const int DEPTH = ${DEPTH};
float inside(vec2 p, vec2 tile, float gap) {
  vec2 q = abs(mod(p, tile) - tile * .5) - tile * .5 + gap * .5;
  float r = min(tile.x, tile.y) * .045;
  q += r;
  float d = length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r;
  return clamp(.5 - d, 0., 1.);
}
void main() {
  vec2 p = vec2(gl_FragCoord.x, size.y - gl_FragCoord.y);
  vec2 tile = size / grid;
  ivec2 cell = ivec2(p / tile);
  vec4 here = texelFetch(tiles, cell, DEPTH);
  vec3 tone = here.rgb;
  float gap = 3. * ratio, cover = inside(p, tile, gap), split = 1.;
  for (int depth = 0; depth < DEPTH; depth++) {
    float near = texture(field, (vec2(cell) + .5) * tile / size).r;
    float rest = depth < ${REST_DEPTH} ? step(.052 + .012 * float(depth), here.a) : 0.;
    float need = .1 + .12 * float(depth);
    split *= max(rest, smoothstep(need, need + .2, near));
    if (split < .003) break;
    tile *= .5;
    cell = ivec2(p / tile);
    here = texelFetch(tiles, cell, DEPTH - 1 - depth);
    gap = min(gap, depth > 3 ? 0. : min(tile.x, tile.y) * .055);
    tone = mix(tone, here.rgb, split);
    cover = mix(cover, gap > 0. ? inside(p, tile, gap) : 1., split);
  }
  color = vec4(tone * mix(.28, 1., cover), 1.);
}`;

/** Averages in light rather than in stored values, so a lantern in a dark tile still glows. The last value is how much a tile hides. */
export function pyramid(pixels: Uint8ClampedArray, width: number, height: number) {
  let level = { width, height, sum: new Float32Array(width * height * 3), square: new Float32Array(width * height) };
  for (let i = 0; i < width * height; i++) for (let c = 0; c < 3; c++) {
    const value = (pixels[i * 4 + c] / 255) ** 2;
    level.sum[i * 3 + c] = value;
    level.square[i] += pixels[i * 4 + c] ** 2 / 65025;
  }
  const levels: { width: number; height: number; data: Uint8Array }[] = [];
  let plain = Float32Array.from({ length: width * height * 3 }, (_, i) => pixels[Math.floor(i / 3) * 4 + i % 3] / 255);
  for (let depth = 0; ; depth++) {
    const { width: w, height: h, sum, square } = level;
    const data = new Uint8Array(w * h * 4);
    for (let i = 0; i < w * h; i++) {
      let mean = 0;
      for (let c = 0; c < 3; c++) { data[i * 4 + c] = Math.round(Math.sqrt(sum[i * 3 + c]) * 255); mean += plain[i * 3 + c] ** 2; }
      data[i * 4 + 3] = Math.min(255, Math.round(Math.sqrt(Math.max(0, square[i] - mean) / 3) * 255));
    }
    levels.push({ width: w, height: h, data });
    if (depth === DEPTH) return levels;
    const next = { width: w / 2, height: h / 2, sum: new Float32Array(w * h * 3 / 4), square: new Float32Array(w * h / 4) };
    const nextPlain = new Float32Array(w * h * 3 / 4);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const from = y * w + x, to = (y >> 1) * next.width + (x >> 1);
      next.square[to] += square[from] / 4;
      for (let c = 0; c < 3; c++) { next.sum[to * 3 + c] += sum[from * 3 + c] / 4; nextPlain[to * 3 + c] += plain[from * 3 + c] / 4; }
    }
    level = next; plain = nextPlain;
  }
}

/** Draws into the canvas until stopped. It works only while something is changing, and rests otherwise. Null where WebGL 2 is missing. */
export function startMosaic(canvas: HTMLCanvasElement, photo: HTMLImageElement, { still, onReady }: { still: boolean; onReady: () => void }) {
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: false, depth: false, powerPreference: "low-power" });
  if (!gl) return null;
  let columns = 0, rows = 0, frame = 0, last = 0, width = 0, height = 0, ready = false;
  let field = new Float32Array(0);
  let program: WebGLProgram, spots: Record<string, WebGLUniformLocation | null>;
  /** Where the pointer is, and where the tiles think it is. */
  const pointer = { x: 0, y: 0, on: false }, felt = { x: 0, y: 0, on: false };

  const build = () => {
    program = gl.createProgram()!;
    for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, source); gl.compileShader(shader); gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return false;
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.bindAttribLocation(program, 0, "at");
    gl.vertexAttribPointer(gl.getAttribLocation(program, "at"), 2, gl.FLOAT, false, 0, 0);
    spots = Object.fromEntries(["tiles", "field", "size", "grid", "ratio"].map(name => [name, gl.getUniformLocation(program, name)]));
    for (const [unit, filter] of [[0, gl.NEAREST_MIPMAP_NEAREST], [1, gl.LINEAR]] as const) {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, unit ? gl.LINEAR : gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    }
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAX_LEVEL, 0);
    gl.uniform1i(spots.tiles, 0); gl.uniform1i(spots.field, 1);
    columns = rows = 0;
    return true;
  };

  /** Whole tiles always fill the frame, so none is ever cut at an edge. */
  const fit = () => {
    const box = canvas.getBoundingClientRect();
    if (!box.width || !box.height) return;
    width = canvas.clientWidth; height = canvas.clientHeight;
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(width * ratio); canvas.height = Math.round(height * ratio);
    const tile = Math.max(64, Math.min(TILE, width / 5));
    const across = Math.max(3, Math.round(width / tile)), down = Math.max(3, Math.round(height / tile));
    const { x, y, w, h } = cropFor(width / height);
    const sheet = document.createElement("canvas");
    sheet.width = across << DEPTH; sheet.height = down << DEPTH;
    const draw = sheet.getContext("2d", { willReadFrequently: true })!;
    draw.imageSmoothingQuality = "high";
    const scale = photo.naturalWidth / PHOTO.width;
    draw.drawImage(photo, x * scale, y * scale, w * scale, h * scale, 0, 0, sheet.width, sheet.height);
    gl.activeTexture(gl.TEXTURE0);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAX_LEVEL, DEPTH);
    pyramid(draw.getImageData(0, 0, sheet.width, sheet.height).data, sheet.width, sheet.height)
      .forEach((level, index) => gl.texImage2D(gl.TEXTURE_2D, index, gl.RGBA, level.width, level.height, 0, gl.RGBA, gl.UNSIGNED_BYTE, level.data));
    if (across !== columns || down !== rows) field = new Float32Array(across * FIELD * down * FIELD);
    columns = across; rows = down;
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(spots.size, canvas.width, canvas.height);
    gl.uniform2f(spots.grid, columns, rows);
    gl.uniform1f(spots.ratio, ratio);
    paint();
    if (!ready) { ready = true; onReady(); }
  };
  const paint = () => {
    gl.activeTexture(gl.TEXTURE1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, columns * FIELD, rows * FIELD, 0, gl.RED, gl.FLOAT, field);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  const step = (now: number) => {
    // A dropped frame slows it down for a moment. It never skips ahead.
    const time = Math.min(.034, Math.max(.001, (now - last) / 1000));
    last = now;
    const follow = 1 - Math.exp(-FOLLOW * time), open = 1 - Math.exp(-OPEN * time), close = 1 - Math.exp(-CLOSE * time);
    felt.x += (pointer.x - felt.x) * follow; felt.y += (pointer.y - felt.y) * follow;
    const reach = REACH * Math.min(width, height), across = columns * FIELD, down = rows * FIELD;
    let most = Math.abs(pointer.x - felt.x) + Math.abs(pointer.y - felt.y) > .5 ? 1 : 0;
    for (let y = 0, i = 0; y < down; y++) {
      const dy = ((y + .5) / down * height - felt.y) / reach;
      for (let x = 0; x < across; x++, i++) {
        const dx = ((x + .5) / across * width - felt.x) / reach;
        const goal = pointer.on ? Math.exp(-(dx * dx + dy * dy)) : 0;
        const change = (goal - field[i]) * (goal > field[i] ? open : close);
        field[i] += change;
        most = Math.max(most, Math.abs(goal - field[i]));
      }
    }
    paint();
    frame = most > .004 ? requestAnimationFrame(step) : 0;
  };
  const wake = () => { if (!frame && !still && columns) { last = performance.now(); frame = requestAnimationFrame(step); } };
  const place = (x: number, y: number) => {
    const box = canvas.getBoundingClientRect();
    pointer.x = x - box.left; pointer.y = y - box.top;
    // It opens where the pointer comes in, and never sweeps over from where it last left.
    if (!pointer.on) { felt.x = pointer.x; felt.y = pointer.y; }
    pointer.on = true;
    wake();
  };
  const move = (event: PointerEvent) => { if (event.pointerType !== "touch") place(event.clientX, event.clientY); };
  // Listening without ever blocking, so a finger opens the tiles and scrolls the page at once.
  const touch = (event: TouchEvent) => place(event.touches[0].clientX, event.touches[0].clientY);
  const leave = () => { pointer.on = false; wake(); };
  const lost = (event: Event) => { event.preventDefault(); cancelAnimationFrame(frame); frame = 0; };
  const back = () => { if (build()) fit(); };

  if (!build()) return null;
  const observer = new ResizeObserver(() => { if (canvas.clientWidth !== width || canvas.clientHeight !== height) fit(); });
  observer.observe(canvas);
  canvas.addEventListener("webglcontextlost", lost);
  canvas.addEventListener("webglcontextrestored", back);
  if (!still) {
    canvas.addEventListener("pointermove", move);
    canvas.addEventListener("pointerleave", leave);
    canvas.addEventListener("touchstart", touch, { passive: true });
    canvas.addEventListener("touchmove", touch, { passive: true });
    canvas.addEventListener("touchend", leave);
    canvas.addEventListener("touchcancel", leave);
  }
  return () => {
    cancelAnimationFrame(frame);
    observer.disconnect();
    canvas.removeEventListener("webglcontextlost", lost);
    canvas.removeEventListener("webglcontextrestored", back);
    canvas.removeEventListener("pointermove", move);
    canvas.removeEventListener("pointerleave", leave);
    canvas.removeEventListener("touchstart", touch);
    canvas.removeEventListener("touchmove", touch);
    canvas.removeEventListener("touchend", leave);
    canvas.removeEventListener("touchcancel", leave);
  };
}
