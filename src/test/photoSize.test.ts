import { afterEach, expect, it, vi } from "vitest";
import vercel from "../../vercel.json";
import { albumPhotos, albums } from "@/lib/photoAlbums";
import { sizedPhoto, photoStart, photoWidth } from "@/lib/photoSize";

afterEach(() => { vi.unstubAllGlobals(); });

it("asks for a copy of every album photo that Vercel is set up to make", () => {
  const hosts = vercel.images.remotePatterns.map(pattern => pattern.hostname);
  for (const photo of albums.flatMap(albumPhotos)) {
    const url = new URL(sizedPhoto(photo, "tile"), "https://seiler.page");
    expect(url.pathname).toBe("/_vercel/image");
    expect(url.searchParams.get("url")).toBe(photo);
    expect(hosts).toContain(new URL(photo).hostname);
    expect(vercel.images.sizes).toContain(Number(url.searchParams.get("w")));
  }
});

it("fits the copy to the screen, and leaves the site's own pictures alone", () => {
  const photo = albumPhotos(albums[0])[0];
  const width = (place: "tile" | "full") => new URL(sizedPhoto(photo, place), "https://seiler.page").searchParams.get("w");
  vi.stubGlobal("innerWidth", 390); vi.stubGlobal("devicePixelRatio", 3);
  expect([width("tile"), width("full")]).toEqual(["1080", "1080"]);
  vi.stubGlobal("innerWidth", 1440); vi.stubGlobal("devicePixelRatio", 2);
  expect([width("tile"), width("full")]).toEqual(["1920", "2560"]);
  expect(sizedPhoto("/project-images/aiindex.jpg", "card")).toBe("/project-images/aiindex.jpg");
});

it("writes the first pictures into the page at the same address the page asks for", () => {
  const src = "https://pub-9c24f6ce599b4e09bac5241fc8f8beb0.r2.dev/Taiwan/one.jpg";
  for (const width of [390, 820, 1395, 1920]) {
    vi.stubGlobal("innerWidth", width);
    const start = photoStart(src, "cover")!;
    // The build prints this function into the HTML, so it has to work on its own.
    const alone = new Function(`return (${photoWidth})`)() as typeof photoWidth;
    expect(start.address + alone(start.share, width, window.devicePixelRatio)).toBe(sizedPhoto(src, "cover"));
  }
});
