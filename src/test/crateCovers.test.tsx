import { cleanup, render, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import Crate from "@/components/Crate";

vi.mock("@tidal-music/player", () => ({}));
const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
const images = () => [...document.querySelectorAll(".crate-cover img")].map(image => image.getAttribute("src")!);
beforeEach(() => {
  vi.stubGlobal("IntersectionObserver", class {
    constructor(private seen: (entries: unknown[]) => void) {}
    observe() { this.seen([{ isIntersecting: true, intersectionRatio: 1 }]); }
    disconnect() {}
  });
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

it("shows only TIDAL's covers, and a plain titled sleeve for a record it lacks", async () => {
  vi.stubGlobal("fetch", vi.fn(async (url: string) => {
    const record = url.split("record=")[1];
    if (!record) return reply({ token: "t", clientId: "c", expires: Date.now() + 9e6 });
    return record === "1" ? reply({}, 404) : reply({ trackId: "5", url: "https://tidal.com/album/7", cover: `https://resources.tidal.com/${record}.jpg` });
  }));
  render(<Crate />);
  await waitFor(() => expect(images().length).toBe(8));
  expect(images().every(src => src.startsWith("https://resources.tidal.com/"))).toBe(true);
  expect(document.querySelectorAll(".crate-title")).toHaveLength(1);
});
it("keeps the site's own covers when TIDAL is off", async () => {
  vi.stubGlobal("fetch", vi.fn(async () => reply({}, 503)));
  render(<Crate />);
  // Only the ones near the front, so a phone never loads the whole row at once.
  await waitFor(() => expect(images().length).toBe(9));
  expect(images().some(src => src.includes("tidal"))).toBe(false);
  // Nothing to play, but still the way to the album.
  expect(document.querySelector(".crate-sound button")).toBeNull();
  expect(document.querySelector(".crate-sleeve[tabindex='0']")).toHaveAttribute("href", expect.stringMatching(/^https:\/\/tidal\.com\//));
});
