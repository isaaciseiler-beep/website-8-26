import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { seattleNight } from "@/lib/daylight";
import { PHOTO_GLOBE_VISIBLE_FRACTION, photoGlobeRasterPlan, type GlobeView } from "@/lib/photoGlobe";

type Props = { view: GlobeView; fraction?: number; /** Real colors, with day and night following Seattle. */ color?: boolean };
// Only render the visible cap. This keeps native-DPR drawing economical on Retina screens.
const VERTEX = `attribute vec2 a_position;
void main() { gl_Position = vec4(a_position, 0.0, 1.0); }`;
const FRAGMENT = `#ifdef GL_OES_standard_derivatives
#extension GL_OES_standard_derivatives : enable
#endif
precision highp float;
uniform sampler2D u_earth; uniform sampler2D u_lights; uniform float u_night; uniform vec2 u_view; uniform vec2 u_resolution; uniform float u_rim_width; uniform float u_color;
void main() {
  // Pixel centers define one exact circle, including fractional viewport sizes.
  vec2 p = vec2(2.0 * gl_FragCoord.x / u_resolution.x - 1.0,
    1.0 - 2.0 * (u_resolution.y - gl_FragCoord.y) / u_resolution.x);
  float radius = length(p);
  float insidePixels = (1.0 - radius) * u_resolution.x * 0.5;
  float coverage = clamp(insidePixels + 0.5, 0.0, 1.0);
  if (coverage <= 0.0) discard;
  vec2 surface = p / max(1.0, radius);
  float z = sqrt(max(0.0, 1.0 - dot(surface, surface)));
  float latitude = asin(clamp(surface.y * cos(u_view.y) + z * sin(u_view.y), -1.0, 1.0));
  float longitude = atan(surface.x, z * cos(u_view.y) - surface.y * sin(u_view.y)) + u_view.x;
  float across = longitude / 6.28318530718 + 0.5;
#ifdef GL_OES_standard_derivatives
  // Behind the pole the angle jumps a full turn, and the wrong mipmap there draws a thin line.
  // Only pixels that see the jump measure from the other side. Never compare the two for equality:
  // everywhere else they tie, and rounding would pick at random and speckle half the globe.
  if (abs(dFdx(across)) + abs(dFdy(across)) > 0.5)
    across = fract((longitude - u_view.x) / 6.28318530718) + u_view.x / 6.28318530718 + 0.5;
#endif
  vec2 uv = vec2(across, 0.5 - latitude / 3.14159265359);
  // Prefilter the horizon in the same pass that draws the surface.
  float horizonBias = mix(3.5, 1.5, u_color) * (1.0 - smoothstep(0.0, u_rim_width, insidePixels));
  vec3 satellite = texture2D(u_earth, uv, horizonBias).rgb;
  float haze = pow(1.0 - z, 1.25);
  float gray = dot(satellite, vec3(0.299, 0.587, 0.114));
  float light = 0.76 + 0.24 * max(0.0, dot(vec3(surface, z), normalize(vec3(-0.5, 0.7, 1.3))));
  gray = pow(gray, 0.78) * light;
  // Match Mapbox: haze evens out bright snow toward the horizon, then the rim dissolves into the page.
  gray = mix(gray, 0.18, 0.62 * haze);
  // In color: the photograph gives the shapes and the light, and a small palette gives the color:
  // warm sand, deep moss, and water close to black with some blue left in it.
  // Sunlight falls from the upper left, and the far side stays dim rather than dark.
  vec3 normal = vec3(surface, z);
  float sun = smoothstep(-0.35, 0.95, dot(normal, normalize(vec3(-0.62, 0.48, 0.62))));
  float bright = dot(satellite, vec3(0.299, 0.587, 0.114));
  float water = smoothstep(0.03, 0.12, satellite.b - max(satellite.r, satellite.g * 0.92));
  // The deepest water is too dark in the photograph to look blue.
  water = max(water, 1.0 - smoothstep(0.045, 0.085, max(satellite.r, satellite.g)));
  float green = smoothstep(-0.01, 0.07, satellite.g - satellite.r);
  float snow = smoothstep(0.62, 0.90, bright) * (1.0 - smoothstep(0.06, 0.16, satellite.r - satellite.b));
  vec3 land = mix(vec3(0.60, 0.47, 0.33), vec3(0.24, 0.33, 0.20), green) * (0.35 + 1.35 * bright);
  land = mix(land, vec3(0.78, 0.77, 0.73), snow);
  vec3 sea = vec3(0.010, 0.026, 0.044) + bright * vec3(0.12, 0.22, 0.32);
  vec3 natural = mix(land, sea, water) * mix(0.32, 1.15, sun);
  // The sun catches the water softly.
  float glint = pow(max(0.0, dot(reflect(vec3(0.0, 0.0, -1.0), normal), normalize(vec3(-0.62, 0.48, 0.62)))), 14.0);
  natural += water * glint * vec3(0.03, 0.035, 0.04);
  // A thin line of air at the very edge, brighter on the sunny side.
  natural += pow(1.0 - z, 4.5) * mix(0.06, 0.40, sun) * vec3(0.50, 0.62, 0.80);
  // At night the same Earth lies under faint moonlight, and the cities come on.
  if (u_night > 0.0) {
    vec3 moonlit = (vec3(dot(land, vec3(0.299, 0.587, 0.114))) * vec3(0.17, 0.21, 0.29) * (1.0 - water) + water * vec3(0.010, 0.017, 0.032)) * mix(0.55, 1.15, sun);
    moonlit += pow(1.0 - z, 4.5) * mix(0.10, 0.34, sun) * vec3(0.30, 0.48, 0.85);
    float city = texture2D(u_lights, uv, horizonBias).r;
    natural = mix(natural, moonlit, u_night);
    natural += u_night * u_night * smoothstep(0.0, 0.35, z) * (city * vec3(2.5, 1.75, 0.95) + city * city * vec3(1.0, 0.9, 0.7));
  }
  vec3 surfaceColor = mix(vec3(gray), natural, u_color);
  coverage *= mix((1.0 - 0.3 * haze) * smoothstep(0.0, u_rim_width, insidePixels), 1.0, u_color);
  // Premultiplied coverage avoids a matte or fringe on either site background.
  gl_FragColor = vec4(surfaceColor * coverage, coverage);
}`;

type ConnectionNavigator = Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };

/** Real NASA satellite imagery, rendered locally when Mapbox is unavailable. */
export default function NativeSatelliteGlobe({ view, fraction = PHOTO_GLOBE_VISIBLE_FRACTION, color = false }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [rendererReady, setRendererReady] = useState(false);
  const [contextGeneration, setContextGeneration] = useState(0);
  const render = useRef<((next: GlobeView) => void) | null>(null);
  const loadLights = useRef<(() => void) | null>(null);
  const currentView = useRef(view);
  currentView.current = view;
  const [night, setNight] = useState(() => color ? seattleNight(new Date()) : 0);
  const currentNight = useRef(night);
  currentNight.current = night;
  const dark = night > 0;

  useEffect(() => {
    if (!color) return;
    const update = () => setNight(seattleNight(new Date()));
    update();
    const timer = setInterval(update, 60_000);
    return () => clearInterval(timer);
  }, [color]);

  useEffect(() => {
    const element = canvas.current;
    const gl = element?.getContext("webgl", { alpha: true, antialias: true, premultipliedAlpha: true, depth: false, stencil: false });
    gl?.getExtension("OES_standard_derivatives");
    if (!element || !gl || gl.getParameter(gl.MAX_TEXTURE_SIZE) < 2048) return;
    let disposed = false;
    const contextLost = (event: Event) => { event.preventDefault(); element.style.opacity = "0"; setRendererReady(false); };
    const contextRestored = () => setContextGeneration(value => value + 1);
    const compile = (type: number, source: string) => {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      return shader;
    };
    const vertex = compile(gl.VERTEX_SHADER, VERTEX);
    const fragment = compile(gl.FRAGMENT_SHADER, FRAGMENT);
    const program = gl.createProgram()!;
    gl.attachShader(program, vertex);
    gl.attachShader(program, fragment);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteProgram(program);
      gl.deleteShader(vertex);
      gl.deleteShader(fragment);
      return;
    }
    element.addEventListener("webglcontextlost", contextLost);
    element.addEventListener("webglcontextrestored", contextRestored);
    gl.useProgram(program);
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const position = gl.getAttribLocation(program, "a_position");
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    const anisotropy = gl.getExtension("EXT_texture_filter_anisotropic");
    if (anisotropy) gl.texParameterf(gl.TEXTURE_2D, anisotropy.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(anisotropy.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
    // City lights sit on their own texture, black until the map arrives.
    const lights = gl.createTexture();
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, lights);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255]));
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.activeTexture(gl.TEXTURE0);
    gl.uniform1i(gl.getUniformLocation(program, "u_earth"), 0);
    gl.uniform1i(gl.getUniformLocation(program, "u_lights"), 1);
    const nightUniform = gl.getUniformLocation(program, "u_night");
    const viewUniform = gl.getUniformLocation(program, "u_view");
    const resolutionUniform = gl.getUniformLocation(program, "u_resolution");
    const rimWidthUniform = gl.getUniformLocation(program, "u_rim_width");
    gl.uniform1f(gl.getUniformLocation(program, "u_color"), color ? 1 : 0);
    const maxTexture = gl.getParameter(gl.MAX_TEXTURE_SIZE) as number;
    const maxViewport = gl.getParameter(gl.MAX_VIEWPORT_DIMS) as Int32Array;
    const maxFramebuffer = Math.min(gl.getParameter(gl.MAX_RENDERBUFFER_SIZE) as number, maxViewport[0], maxViewport[1] / fraction);
    const connection = navigator as ConnectionNavigator;
    const plan = (width = element.clientWidth) => photoGlobeRasterPlan(width, window.devicePixelRatio || 1, maxTexture, maxFramebuffer, (connection.deviceMemory ?? 8) <= 4, Boolean(connection.connection?.saveData), fraction);
    let ready = false;
    let loadedTextureWidth = 0;
    let requestedTextureWidth = 0;
    const pendingImages = new Set<HTMLImageElement>();
    const draw = (next: GlobeView) => {
      if (!ready || disposed || gl.isContextLost()) return;
      const width = element.clientWidth;
      const raster = plan(width);
      if (element.width !== raster.width || element.height !== raster.height) {
        element.width = raster.width;
        element.height = raster.height;
        // Keep device pixels square; the final partial row is clipped by the cap.
        element.style.height = `${raster.height / raster.width * 100}%`;
      }
      gl.viewport(0, 0, raster.width, raster.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform2f(resolutionUniform, raster.width, raster.height);
      gl.uniform2f(viewUniform, next.longitude * Math.PI / 180, next.latitude * Math.PI / 180);
      gl.uniform1f(nightUniform, currentNight.current);
      gl.uniform1f(rimWidthUniform, 14 * raster.width / Math.max(1, width));
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };
    const loadTexture = () => {
      const raster = plan();
      if (requestedTextureWidth >= raster.textureWidth) return;
      requestedTextureWidth = raster.textureWidth;
      const image = new Image();
      pendingImages.add(image);
      image.decoding = "async";
      image.onload = () => {
        pendingImages.delete(image);
        if (disposed || gl.isContextLost() || image.width < loadedTextureWidth) return;
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        loadedTextureWidth = image.width;
        element.dataset.textureWidth = String(image.width);
        ready = true;
        draw(currentView.current);
        element.style.opacity = "1";
        setRendererReady(true);
      };
      image.onerror = () => { pendingImages.delete(image); requestedTextureWidth = loadedTextureWidth; };
      image.src = color ? raster.texturePath.replace("nasa-satellite", "nasa-summer") : raster.texturePath;
    };
    let lightsWanted = false;
    loadLights.current = () => {
      if (lightsWanted) return;
      lightsWanted = true;
      const image = new Image();
      pendingImages.add(image);
      image.decoding = "async";
      image.onload = () => {
        pendingImages.delete(image);
        if (disposed || gl.isContextLost()) return;
        gl.activeTexture(gl.TEXTURE1);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        gl.activeTexture(gl.TEXTURE0);
        draw(currentView.current);
      };
      image.onerror = () => { pendingImages.delete(image); lightsWanted = false; };
      image.src = `/images/globe/nasa-lights-${plan().textureWidth > 2048 ? 4 : 2}k.jpg`;
    };
    if (currentNight.current > 0) loadLights.current();
    render.current = draw;
    loadTexture();
    const resize = () => { draw(currentView.current); loadTexture(); };
    const observer = new ResizeObserver(resize);
    observer.observe(element);
    window.addEventListener("resize", resize, { passive: true });
    return () => {
      disposed = true;
      element.removeEventListener("webglcontextlost", contextLost);
      element.removeEventListener("webglcontextrestored", contextRestored);
      window.removeEventListener("resize", resize);
      pendingImages.forEach(image => { image.onload = null; image.onerror = null; });
      render.current = null;
      loadLights.current = null;
      observer.disconnect();
      gl.deleteTexture(texture);
      gl.deleteTexture(lights);
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      gl.deleteShader(vertex);
      gl.deleteShader(fragment);
    };
  }, [contextGeneration, color, fraction]);

  useEffect(() => { if (dark) loadLights.current?.(); }, [dark]);
  useLayoutEffect(() => { render.current?.(view); }, [view, night]);
  return <div className="photo-globe-satellite-fallback" data-renderer={rendererReady ? "webgl" : "static"} style={{ backgroundPosition: `${50 - view.longitude / 3.6}% center`, filter: !rendererReady && dark ? `brightness(${1 - 0.72 * night})` : undefined }} aria-hidden="true">
    <canvas ref={canvas} className="photo-globe-satellite" style={{ height: `${fraction * 100}%` }} />
  </div>;
}
