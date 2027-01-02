import { readdirSync } from "node:fs";
import { afterEach, expect, it, vi } from "vitest";
import vercel from "../../vercel.json";
import { albumPhotos, albums, coverFor, photoUrl } from "@/lib/photoAlbums";
import { photoReplacements } from "@/lib/photoReplacements";
import { SMALL_WIDTHS, smallCopy, sizedPhoto, photoStart, photoWidth } from "@/lib/photoSize";

afterEach(() => { vi.unstubAllGlobals(); });

it("asks for a copy of every album photo that Vercel is set up to make", () => {
  const hosts = vercel.images.remotePatterns.map(pattern => pattern.hostname);
  for (const photo of albums.flatMap(albumPhotos)) {
    const url = new URL(sizedPhoto(photo, "tile"), "https://seiler.page");
    if (photo.endsWith("/image_8.jpg")) { expect(url.pathname).toBe("/photo-strip/27-l.jpg"); continue; }
    if (smallCopy(photo)) { expect(SMALL_WIDTHS.map(width => `/small-photos/${smallCopy(photo)}-${width}.avif`)).toContain(url.pathname); continue; }
    expect(url.pathname).toBe("/_vercel/image");
    expect(url.searchParams.get("url")).toBe(photo);
    expect(hosts).toContain(new URL(photo).hostname);
    expect(vercel.images.sizes).toContain(Number(url.searchParams.get("w")));
  }
});

it("fits the copy to the screen, and uses the light copies of the site's own pictures", () => {
  const photo = albumPhotos(albums[0])[0];
  const width = (place: "tile" | "full") => new URL(sizedPhoto(photo, place), "https://seiler.page").searchParams.get("w");
  vi.stubGlobal("innerWidth", 390); vi.stubGlobal("devicePixelRatio", 3);
  expect([width("tile"), width("full")]).toEqual(["1080", "1080"]);
  vi.stubGlobal("innerWidth", 1440); vi.stubGlobal("devicePixelRatio", 2);
  expect([width("tile"), width("full")]).toEqual(["1920", "2560"]);
  expect(sizedPhoto("/project-images/aiindex.jpg", "card")).toBe("/project-images/aiindex-1600.avif");
  expect(sizedPhoto("/icon.svg", "card")).toBe("/icon.svg");
});

it("asks for enough pixels to fill a cover, whose wide photo runs past both sides of its frame", () => {
  const full = albums.flatMap(albumPhotos).find(photo => photo.endsWith("/hk.JPG"))!;
  const small = albums.flatMap(albumPhotos).find(photo => photo.includes("_1_105_c"))!;
  const width = (photo: string) => Number(new URL(sizedPhoto(photo, "cover"), "https://seiler.page").searchParams.get("w"));
  vi.stubGlobal("devicePixelRatio", 2);
  // Window width, then columns of covers. The page keeps 24px at each side.
  for (const [screen, columns] of [[390, 2], [820, 2], [1100, 3], [1440, 3], [1600, 3]]) {
    vi.stubGlobal("innerWidth", screen);
    expect(width(full)).toBeGreaterThan((screen - 48) / columns * 2.25 * 2 * .85);
    expect(Number(/-(\d+)\.avif$/.exec(sizedPhoto(small, "cover"))![1])).toBeGreaterThanOrEqual(Math.min(2048, (screen - 48) / columns * 2.25 * 2 * .85));
  }
});

it("has both copies of each of the site's own pictures", () => {
  for (const folder of ["project-images", "ai-state-index"]) {
    const files = readdirSync(`public/${folder}`);
    for (const file of files.filter(name => name.endsWith(".jpg"))) for (const width of [960, 1600]) expect(files).toContain(file.replace(".jpg", `-${width}.avif`));
  }
});

it("opens every album on a photo that is in it", () => {
  for (const album of albums) {
    expect(albumPhotos(album)).toContain(coverFor(album));
    if (album.cover) expect(coverFor(album)).toMatch(new RegExp(`${album.cover}$`));
  }
});

it("writes the first pictures into the page at the same address the page asks for", () => {
  const large = "https://pub-9c24f6ce599b4e09bac5241fc8f8beb0.r2.dev/Taiwan/one.jpg";
  const small = "https://pub-9c24f6ce599b4e09bac5241fc8f8beb0.r2.dev/Taiwan/one_1_105_c.jpeg";
  for (const src of [large, small]) for (const width of [390, 820, 1395, 1920]) {
    vi.stubGlobal("innerWidth", width);
    // The build writes these into the page as JSON, where a missing list turns into null.
    const { address, share, most, widths, end = "" } = photoStart(src, "cover")!;
    const start = { address, ...JSON.parse(JSON.stringify({ share, most, widths: [widths][0] ?? null })) };
    // The build prints this function into the HTML, so it has to work on its own.
    const alone = new Function(`return (${photoWidth})`)() as typeof photoWidth;
    expect(start.address + alone(start.share, width, window.devicePixelRatio, start.most, start.widths) + end).toBe(sizedPhoto(src, "cover"));
  }
});

it("shows a bigger file wherever its small one was used, once it is listed", () => {
  const [folder, id] = ["Taiwan", "084E90AE-5E4B-4982-BE65-5A9CEAA675A8"];
  const bigger = "https://pub-9c24f6ce599b4e09bac5241fc8f8beb0.r2.dev/Taiwan/full/one.jpg";
  photoReplacements[id] = bigger;
  expect(photoUrl(folder, `${id}_1_105_c.jpeg`)).toBe(bigger);
  expect(sizedPhoto(bigger, "tile")).toContain("/_vercel/image");
  delete photoReplacements[id];
  expect(photoUrl(folder, `${id}_1_105_c.jpeg`)).toContain("_1_105_c");
});
