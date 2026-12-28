import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import MusicPage from "@/pages/MusicPage";
import { musicAlbums } from "@/lib/musicAlbums";

vi.mock("@/components/Sidebar", () => ({ default: ({ open }: { open: boolean }) => open ? <nav aria-label="Site navigation" /> : null }));
vi.mock("@/components/SiteHeader", () => ({ default: ({ onToggle }: { onToggle: () => void }) => <button onClick={onToggle}>Menu</button> }));

let frames: FrameRequestCallback[] = [];
let clock = 0;
/** Runs animation frames until the dial comes to rest. */
const rest = () => act(() => { for (let count = 0; frames.length && count < 600; count++) frames.shift()!(clock += 16); });
const tuned = (index: number) => expect(screen.getByRole("link", { name: `Listen to ${musicAlbums[index].album} by ${musicAlbums[index].artist} on Spotify` })).toHaveAttribute("href", musicAlbums[index].spotifyUrl);
const dial = () => screen.getByRole("slider", { name: "Tune the radio" });
const pointer = (type: string, x: number) => {
  const event = new Event(type, { bubbles: true, cancelable: true });
  Object.assign(event, { pointerId: 7, pointerType: "mouse", button: 0, isPrimary: true, clientX: x, clientY: 100 });
  fireEvent(dial(), event);
};

describe("Music radio", () => {
  beforeEach(() => {
    frames = [];
    clock = 0;
    vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => { frames.push(callback); return frames.length; });
    vi.stubGlobal("cancelAnimationFrame", vi.fn());
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
  });
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    document.body.style.overflow = "";
    document.documentElement.style.overflow = "";
  });

  it("starts tuned to the first album, with every album on the dial and no sound", () => {
    const fetcher = vi.fn();
    vi.stubGlobal("fetch", fetcher);
    render(<MusicPage />);
    rest();
    tuned(0);
    expect(document.querySelectorAll(".radio-stations i")).toHaveLength(musicAlbums.length);
    expect(screen.getByRole("button", { name: "Sound" })).toHaveAttribute("aria-pressed", "false");
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("tunes from the keyboard, stops at both ends, and announces the station", () => {
    render(<MusicPage />);
    fireEvent.keyDown(dial(), { key: "ArrowLeft" }); rest(); tuned(0);
    fireEvent.keyDown(dial(), { key: "ArrowRight" }); rest(); tuned(1);
    expect(dial()).toHaveAttribute("aria-valuetext", `${musicAlbums[1].album} by ${musicAlbums[1].artist}`);
    fireEvent.keyDown(dial(), { key: "End" }); rest(); tuned(musicAlbums.length - 1);
    fireEvent.keyDown(dial(), { key: "ArrowRight" }); rest(); tuned(musicAlbums.length - 1);
    fireEvent.keyDown(dial(), { key: "Home" }); rest(); tuned(0);
  });

  it("follows the pointer along the scale, settles on a station, and does not treat the release as a click", () => {
    const width = 212;
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({ left: 0, top: 0, right: width, bottom: 40, width, height: 40, x: 0, y: 0, toJSON: () => ({}) });
    render(<MusicPage />);
    pointer("pointerdown", 7);
    pointer("pointermove", 30);
    pointer("pointermove", 47);
    pointer("pointerup", 47);
    expect(fireEvent.click(dial(), { detail: 1, clientX: 190 })).toBe(false);
    rest();
    tuned(4);
    fireEvent.click(dial(), { detail: 1, clientX: 127 });
    rest();
    tuned(12);
  });

  it("scrolls between stations and leaves pinch zoom alone", () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    render(<MusicPage />);
    const main = screen.getByRole("main");
    for (let count = 0; count < 4; count++) fireEvent.wheel(main, { deltaY: 120 });
    act(() => { vi.advanceTimersByTime(200); });
    rest();
    tuned(1);
    const zoom = new WheelEvent("wheel", { deltaY: 100, bubbles: true, cancelable: true });
    Object.defineProperty(zoom, "ctrlKey", { value: true });
    expect(main.dispatchEvent(zoom)).toBe(true);
  });

  it("does not move while the site menu is open", () => {
    render(<MusicPage />);
    fireEvent.click(screen.getByRole("button", { name: "Menu" }));
    fireEvent.keyDown(dial(), { key: "ArrowRight" });
    fireEvent.wheel(screen.getByRole("main"), { deltaY: 400 });
    rest();
    tuned(0);
  });

  it("jumps straight to the station, with no static, under reduced motion", () => {
    vi.spyOn(window, "matchMedia").mockImplementation(query => ({
      matches: query.includes("prefers-reduced-motion"), media: query, onchange: null,
      addEventListener: vi.fn(), removeEventListener: vi.fn(), addListener: vi.fn(), removeListener: vi.fn(), dispatchEvent: () => true,
    }));
    render(<MusicPage />);
    rest();
    fireEvent.keyDown(dial(), { key: "End" });
    act(() => { frames.shift()!(clock += 16); });
    tuned(musicAlbums.length - 1);
    expect(document.querySelector(".radio-speaker")).toHaveAttribute("data-clear", "true");
    expect(frames).toHaveLength(0);
  });

  it("locks page scrolling only while it is open", () => {
    document.body.style.overflow = "clip";
    const page = render(<MusicPage />);
    expect(document.body.style.overflow).toBe("hidden");
    page.unmount();
    expect(document.body.style.overflow).toBe("clip");
  });
});
