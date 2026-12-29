import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import Crate from "@/components/Crate";
import MusicPage from "@/pages/MusicPage";
import { musicAlbums } from "@/lib/musicAlbums";

vi.mock("@/components/Sidebar", () => ({ default: ({ open }: { open: boolean }) => open ? <nav aria-label="Site navigation" /> : null }));
vi.mock("@/components/SiteHeader", () => ({ default: ({ onToggle }: { onToggle: () => void }) => <button onClick={onToggle}>Menu</button> }));

let frames: FrameRequestCallback[] = [];
let clock = 0;
/** Runs animation frames until the stack comes to rest. */
const rest = () => act(() => { for (let count = 0; frames.length && count < 600; count++) frames.shift()!(clock += 16); });
const nameOf = (index: number) => `${musicAlbums[index].album} by ${musicAlbums[index].artist}, on TIDAL`;
/** Only the front sleeve is offered to screen readers and the Tab key. */
const inFront = (index: number) => {
  const links = screen.getAllByRole("link");
  expect(links).toHaveLength(1);
  expect(links[0]).toHaveAccessibleName(nameOf(index));
  expect(links[0]).toHaveAttribute("href", expect.stringMatching(/^https:\/\/tidal\.com\//));
};
const crate = () => screen.getByRole("group", { name: /Records/ });
const pointer = (type: string, x: number, y: number, pointerType = "mouse") => {
  const event = new Event(type, { bubbles: true, cancelable: true });
  Object.assign(event, { pointerId: 7, pointerType, button: 0, isPrimary: true, clientX: x, clientY: y });
  fireEvent(crate(), event);
};

describe("Record stack", () => {
  beforeEach(() => {
    frames = [];
    clock = 0;
    vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => { frames.push(callback); return frames.length; });
    vi.stubGlobal("cancelAnimationFrame", vi.fn());
  });
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    document.body.style.overflow = "";
    document.documentElement.style.overflow = "";
  });

  it("flips from the keyboard, loops past either end, and keeps focus on the front record", () => {
    render(<MusicPage />);
    rest(); inFront(0);
    screen.getByRole("link").focus();
    fireEvent.keyDown(crate(), { key: "ArrowLeft" }); rest(); inFront(musicAlbums.length - 1);
    fireEvent.keyDown(crate(), { key: "ArrowRight" }); rest(); inFront(0);
    fireEvent.keyDown(crate(), { key: "ArrowRight" }); rest(); inFront(1);
    expect(screen.getByRole("link")).toHaveFocus();
    fireEvent.keyDown(crate(), { key: "End" }); rest(); inFront(musicAlbums.length - 1);
    fireEvent.keyDown(crate(), { key: "Home" }); rest(); inFront(0);
  });

  it("never moves by itself", () => {
    render(<Crate inline />);
    rest();
    expect(frames).toHaveLength(0);
    inFront(0);
  });

  it("brings a record behind to the front, and opens only the front one", () => {
    const { container } = render(<Crate />);
    rest();
    const sleeves = container.querySelectorAll("a");
    expect(fireEvent.click(sleeves[3])).toBe(false);
    rest(); inFront(3);
    expect(fireEvent.click(sleeves[3])).toBe(true);
  });

  it("pulls a sleeve down with the mouse without opening it", () => {
    render(<Crate inline />);
    rest();
    pointer("pointerdown", 0, 100);
    pointer("pointermove", 0, 200);
    pointer("pointermove", 0, 260);
    pointer("pointerup", 0, 260);
    expect(fireEvent.click(screen.getByRole("link"), { detail: 1 })).toBe(false);
    rest(); inFront(1);
  });

  it("lets a longer page scroll past, and flips on a sideways swipe", () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    render(<Crate inline />);
    rest();
    expect(fireEvent.wheel(crate(), { deltaY: 400 })).toBe(true);
    pointer("pointerdown", 200, 100, "touch");
    pointer("pointermove", 200, 300, "touch");
    pointer("pointerup", 200, 300, "touch");
    rest(); inFront(0);
    pointer("pointerdown", 200, 100, "touch");
    pointer("pointermove", 150, 100, "touch");
    // The touched sleeve gives up its own capture as the stack takes over.
    fireEvent(screen.getByRole("link"), new MouseEvent("lostpointercapture", { bubbles: true }));
    pointer("pointermove", 60, 100, "touch");
    pointer("pointerup", 60, 100, "touch");
    rest(); inFront(1);
  });

  it("flips on any scroll on its own page, leaves pinch zoom alone, and rests under the menu", () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    render(<MusicPage />);
    for (let count = 0; count < 3; count++) fireEvent.wheel(crate(), { deltaY: 120 });
    act(() => { vi.advanceTimersByTime(200); });
    rest(); inFront(1);
    const zoom = new WheelEvent("wheel", { deltaY: 100, bubbles: true, cancelable: true });
    Object.defineProperty(zoom, "ctrlKey", { value: true });
    expect(crate().dispatchEvent(zoom)).toBe(true);
    fireEvent.click(screen.getByRole("button", { name: "Menu" }));
    fireEvent.keyDown(crate(), { key: "End" });
    rest(); inFront(1);
  });

  it("locks page scrolling only while the full page is open", () => {
    document.body.style.overflow = "clip";
    const page = render(<MusicPage />);
    expect(document.body.style.overflow).toBe("hidden");
    page.unmount();
    expect(document.body.style.overflow).toBe("clip");
  });
});
