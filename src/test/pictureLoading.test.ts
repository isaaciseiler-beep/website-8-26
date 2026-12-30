import { afterEach, expect, it, vi } from "vitest";
import { arrive, prepareFrames } from "@/lib/pictureLoading";

const frameAt = (left: number, top: number) => {
  const frame = document.createElement("div");
  frame.className = "loading-frame";
  frame.getBoundingClientRect = () => ({ left, top }) as DOMRect;
  return frame;
};

afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); });

it("starts each block one step after the last along a row, and never waits more than one pulse", () => {
  const order = (frame: HTMLElement) => frame.style.getPropertyValue("--order");
  const [third, first, second, below] = [frameAt(800, 0), frameAt(0, 0), frameAt(400, 0), frameAt(0, 500)];
  prepareFrames([third, first, second, below]);
  expect([first, second, third, below].map(order)).toEqual(["0", "1", "2", "1"]);
  expect(first.dataset.held).toBeUndefined();
  const column = Array.from({ length: 30 }, (_, index) => frameAt(0, index * 600));
  prepareFrames(column);
  expect(Math.max(...column.map(frame => +order(frame)))).toBe(19);
});

it("fades a picture in over its block, and skips a block that never had time to show", async () => {
  vi.useFakeTimers();
  for (const [opacity, kind] of [["1", ""], ["0", "quick"]]) {
    vi.spyOn(window, "getComputedStyle").mockReturnValue({ opacity } as CSSStyleDeclaration);
    const frame = frameAt(0, 0);
    const [cover, later] = [new Image(), new Image()];
    frame.append(cover, later);
    void arrive(later);
    expect(frame.dataset.held).toBeUndefined();
    void arrive(cover);
    expect(frame.dataset.held).toBe(kind);
    await vi.advanceTimersByTimeAsync(100);
    expect(frame.dataset.held).toBeUndefined();
    expect(frame.dataset.arriving).toBe(kind);
    await vi.advanceTimersByTimeAsync(300);
    expect(frame.dataset.arriving).toBeUndefined();
  }
});
