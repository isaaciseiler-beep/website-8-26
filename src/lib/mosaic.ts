/** The portrait as one grid of small, equal squares, each a single color. Near the pointer a square turns into its own piece of the photo. The grid itself never changes. */

export const PHOTO = { src: "/images/about-street.jpg", width: 1024, height: 768, /** The middle of the face, which every crop keeps. */ face: { x: 545, y: 505 } };

/** This many squares cross the shorter side, whatever its size, so the face always reads. On screen they stay between these widths. */
const ACROSS = 108, SMALLEST = 5, LARGEST = 11;
/** The pointer's reach, as a part of the picture's shorter side. */
const REACH = .24;
/** How quickly squares clear for the pointer, and how slowly they fill again. */
const OPEN = 6, CLOSE = 1.35, FOLLOW = 9;
/** Each square's color comes from this many samples across. */
const FINE = 8;
/** How much darker the hairline between squares is than the square itself. A whole pixel is twice as wide on an ordinary screen, so there it is half as dark. */
const LINE = .1;

/** The largest part of the photo with the frame's shape that keeps the face in view. */
export function cropFor(aspect: number, { width, height, face } = PHOTO) {
  const w = Math.min(width, height * aspect), h = Math.min(height, width / aspect);
  const within = (value: number, most: number) => Math.max(0, Math.min(most, value));
  return { x: within(face.x - w / 2, width - w), y: within(face.y - h * .6, height - h), w, h };
}

const VERTEX = `#version 300 es
in vec2 at; void main() { gl_Position = vec4(at, 0., 1.); }`;
// Lines sit on whole screen pixels, so all of them are equally fine.
const FRAGMENT = `#version 300 es
precision highp float; precision highp sampler2D;
uniform sampler2D colors, field, photo; uniform vec2 size, grid; uniform vec4 crop; uniform float line;
out vec4 color;
void main() {
  vec2 p = vec2(gl_FragCoord.x, size.y - gl_FragCoord.y);
  ivec2 square = ivec2(p * grid / size);
  vec3 plain = texelFetch(colors, square, 0).rgb;
  vec3 real = texture(photo, crop.xy + p / size * crop.zw).rgb;
  vec3 tone = mix(plain, real, smoothstep(.06, .8, texelFetch(field, square, 0).r));
  bool edge = min(p.x, p.y) > 1. && any(notEqual(ivec2((p - 1.) * grid / size), square));
  color = vec4(edge ? tone * line : tone, 1.);
}`;

/** One color for each square, averaged in light rather than in stored values, so a lantern in a dark square still glows. */
export function averages(pixels: Uint8ClampedArray, columns: number, rows: number, fine = FINE) {
  const sums = new Float32Array(columns * rows * 3), out = new Uint8Array(columns * rows * 4).fill(255);
  for (let y = 0, i = 0; y < rows * fine; y++) for (let x = 0; x < columns * fine; x++, i += 4) {
    const to = (Math.floor(y / fine) * columns + Math.floor(x / fine)) * 3;
    for (let c = 0; c < 3; c++) sums[to + c] += (pixels[i + c] / 255) ** 2;
  }
  for (let i = 0; i < columns * rows; i++) for (let c = 0; c < 3; c++) out[i * 4 + c] = Math.round(Math.sqrt(sums[i * 3 + c] / fine ** 2) * 255);
  return out;
}

/** How many squares fill a frame. They are always whole, so none is ever cut at an edge. */
export function gridFor(width: number, height: number) {
  const columns = Math.max(1, Math.round(width / Math.max(SMALLEST, Math.min(LARGEST, Math.min(width, height) / ACROSS))));
  return { columns, rows: Math.max(1, Math.round(height / (width / columns))) };
}

/** Draws into the canvas until stopped. It works only while something is changing, and rests otherwise. Null where WebGL 2 is missing. */
export function startMosaic(canvas: HTMLCanvasElement, photo: HTMLImageElement, { still, onReady }: { still: boolean; onReady: () => void }) {
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: false, depth: false, powerPreference: "low-power" });
  if (!gl) return null;
  let columns = 0, rows = 0, frame = 0, last = 0, width = 0, height = 0, ready = false;
  let field = new Float32Array(0);
  let program: WebGLProgram, spots: Record<string, WebGLUniformLocation | null>;
  /** Where the pointer is, and where the squares think it is. */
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
    spots = Object.fromEntries(["colors", "field", "photo", "size", "grid", "crop", "line"].map(name => [name, gl.getUniformLocation(program, name)]));
    for (const [unit, name, filter] of [[0, "colors", gl.NEAREST], [1, "field", gl.NEAREST], [2, "photo", gl.LINEAR]] as const) {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.uniform1i(spots[name], unit);
    }
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, photo);
    columns = rows = 0;
    return true;
  };

  const fit = () => {
    const box = canvas.getBoundingClientRect();
    if (!box.width || !box.height) return;
    width = canvas.clientWidth; height = canvas.clientHeight;
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(width * ratio); canvas.height = Math.round(height * ratio);
    const { columns: across, rows: down } = gridFor(width, height);
    const { x, y, w, h } = cropFor(width / height);
    const sheet = document.createElement("canvas");
    sheet.width = across * FINE; sheet.height = down * FINE;
    const draw = sheet.getContext("2d", { willReadFrequently: true })!;
    draw.imageSmoothingQuality = "high";
    const scale = photo.naturalWidth / PHOTO.width;
    draw.drawImage(photo, x * scale, y * scale, w * scale, h * scale, 0, 0, sheet.width, sheet.height);
    gl.activeTexture(gl.TEXTURE0);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, across, down, 0, gl.RGBA, gl.UNSIGNED_BYTE, averages(draw.getImageData(0, 0, sheet.width, sheet.height).data, across, down));
    if (across !== columns || down !== rows) field = new Float32Array(across * down);
    columns = across; rows = down;
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(spots.size, canvas.width, canvas.height);
    gl.uniform2f(spots.grid, columns, rows);
    gl.uniform1f(spots.line, 1 - LINE * ratio);
    gl.uniform4f(spots.crop, x / PHOTO.width, y / PHOTO.height, w / PHOTO.width, h / PHOTO.height);
    paint();
    if (!ready) { ready = true; onReady(); }
  };
  const paint = () => {
    gl.activeTexture(gl.TEXTURE1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, columns, rows, 0, gl.RED, gl.FLOAT, field);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  const step = (now: number) => {
    // A dropped frame slows it down for a moment. It never skips ahead.
    const time = Math.min(.034, Math.max(.001, (now - last) / 1000));
    last = now;
    const follow = 1 - Math.exp(-FOLLOW * time), open = 1 - Math.exp(-OPEN * time), close = 1 - Math.exp(-CLOSE * time);
    felt.x += (pointer.x - felt.x) * follow; felt.y += (pointer.y - felt.y) * follow;
    const reach = REACH * Math.min(width, height);
    const near = (count: number, length: number, at: number) => Float32Array.from({ length: count }, (_, i) => Math.exp(-((((i + .5) / count * length - at) / reach) ** 2)));
    const besideX = near(columns, width, felt.x), besideY = near(rows, height, felt.y);
    let most = Math.abs(pointer.x - felt.x) + Math.abs(pointer.y - felt.y) > .5 ? 1 : 0;
    for (let y = 0, i = 0; y < rows; y++) for (let x = 0; x < columns; x++, i++) {
      const gap = (pointer.on ? besideX[x] * besideY[y] : 0) - field[i];
      field[i] += gap * (gap > 0 ? open : close);
      most = Math.max(most, Math.abs(gap));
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
  // Listening without ever blocking, so a finger clears the squares and scrolls the page at once.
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
