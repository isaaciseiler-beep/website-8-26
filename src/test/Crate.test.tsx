import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import Crate from "@/components/Crate";
import { musicAlbums } from "@/lib/musicAlbums";

let frames: FrameRequestCallback[] = [];
let clock = 0;
/** When the next event happens. Events in a test would otherwise land in the same instant, like an impossibly fast hand. */
let now = 0;
const later = <T extends Event>(event: T, gap = 90) => { Object.defineProperty(event, "timeStamp", { value: now += gap }); return event; };
/** Runs animation frames until the stack comes to rest. */
const rest = () => act(() => { for (let count = 0; frames.length && count < 600; count++) frames.shift()!(clock += 16); });
const nameOf = (index: number) => `${musicAlbums[index].album} by ${musicAlbums[index].artist}, on TIDAL`;
/** Only the front sleeve is offered to screen readers and the Tab key. */
const inFront = (index: number) => {
  const links = screen.getAllByRole("link").filter(link => link.classList.contains("crate-sleeve"));
  expect(links).toHaveLength(1);
  expect(links[0]).toHaveAccessibleName(nameOf(index));
  expect(links[0]).toHaveAttribute("href", expect.stringMatching(/^https:\/\/tidal\.com\//));
};
const sleeve = () => screen.getAllByRole("link").find(link => link.classList.contains("crate-sleeve"))!;
const crate = () => screen.getByRole("group", { name: /Records/ });
const pointer = (type: string, x: number, y: number, pointerType = "mouse") => {
  const event = new Event(type, { bubbles: true, cancelable: true });
  Object.assign(event, { pointerId: 7, pointerType, button: 0, isPrimary: true, clientX: x, clientY: y });
  fireEvent(crate(), later(event));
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
  });

  it("flips from the keyboard, loops past either end, and keeps focus on the front record", () => {
    render(<Crate />);
    rest(); inFront(0);
    sleeve().focus();
    fireEvent.keyDown(crate(), { key: "ArrowLeft" }); rest(); inFront(musicAlbums.length - 1);
    fireEvent.keyDown(crate(), { key: "ArrowRight" }); rest(); inFront(0);
    fireEvent.keyDown(crate(), { key: "ArrowRight" }); rest(); inFront(1);
    expect(sleeve()).toHaveFocus();
    fireEvent.keyDown(crate(), { key: "End" }); rest(); inFront(musicAlbums.length - 1);
    fireEvent.keyDown(crate(), { key: "Home" }); rest(); inFront(0);
  });

  it("never moves by itself", () => {
    render(<Crate />);
    rest();
    expect(frames).toHaveLength(0);
    inFront(0);
  });

  it("names only the record at the left edge", () => {
    const { container } = render(<Crate />);
    rest();
    const names = () => [...container.querySelectorAll<HTMLElement>("a.crate-sleeve")].filter(sleeve => Number(sleeve.style.getPropertyValue("--named")) === 1).map(sleeve => sleeve.querySelector(".crate-caption")!.textContent);
    fireEvent.click(container.querySelectorAll("a.crate-sleeve")[1]);
    for (let count = 0; frames.length && count < 200; count++) { act(() => { frames.shift()!(clock += 16); }); expect(names().length).toBeLessThan(2); }
    expect(names()).toHaveLength(1);
    expect(names()[0]).toBe(musicAlbums[1].album + musicAlbums[1].artist);
  });

  it("brings a record behind to the front, and opens only the front one", () => {
    const { container } = render(<Crate />);
    rest();
    const sleeves = container.querySelectorAll("a.crate-sleeve");
    expect(fireEvent.click(sleeves[3])).toBe(false);
    rest(); inFront(3);
    expect(fireEvent.click(sleeves[3])).toBe(true);
  });

  it("drags the row with the mouse without opening it", () => {
    render(<Crate />);
    rest();
    pointer("pointerdown", 500, 100);
    pointer("pointermove", 300, 100);
    pointer("pointermove", 180, 100);
    pointer("pointerup", 180, 100);
    expect(fireEvent.click(sleeve(), { detail: 1 })).toBe(false);
    rest(); inFront(1);
  });

  it("lets a longer page scroll past, and flips on a sideways swipe", () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    render(<Crate />);
    rest();
    expect(fireEvent.wheel(crate(), { deltaY: 400 })).toBe(true);
    pointer("pointerdown", 200, 100, "touch");
    pointer("pointermove", 200, 300, "touch");
    pointer("pointerup", 200, 300, "touch");
    rest(); inFront(0);
    pointer("pointerdown", 200, 100, "touch");
    pointer("pointermove", 150, 100, "touch");
    // The touched sleeve gives up its own capture as the stack takes over.
    fireEvent(sleeve(), new MouseEvent("lostpointercapture", { bubbles: true }));
    pointer("pointermove", 60, 100, "touch");
    pointer("pointerup", 60, 100, "touch");
    rest(); inFront(1);
  });

  it("follows a sideways scroll, and leaves pinch zoom alone", () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    render(<Crate />);
    for (let count = 0; count < 3; count++) expect(crate().dispatchEvent(later(new WheelEvent("wheel", { deltaX: 60, bubbles: true, cancelable: true }), 40))).toBe(false);
    act(() => { vi.advanceTimersByTime(200); });
    rest(); inFront(1);
    const zoom = new WheelEvent("wheel", { deltaX: 100, bubbles: true, cancelable: true });
    Object.defineProperty(zoom, "ctrlKey", { value: true });
    expect(crate().dispatchEvent(zoom)).toBe(true);
  });
});
