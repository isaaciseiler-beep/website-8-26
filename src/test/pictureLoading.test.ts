import { afterEach, expect, it, vi } from "vitest";
import { arrive, prepareFrame } from "@/lib/pictureLoading";

const frameAt = (left: number) => {
  const frame = document.createElement("div");
  frame.className = "loading-frame";
  frame.getBoundingClientRect = () => ({ left, top: 0, height: window.innerHeight }) as DOMRect;
  return frame;
};

afterEach(() => { vi.useRealTimers(); });

it("puts the light at one place in the window, whichever frame it is seen through", () => {
  const [first, second] = [frameAt(0), frameAt(400)];
  [first, second].forEach(prepareFrame);
  expect(parseInt(first.style.getPropertyValue("--window-x"))).toBe(parseInt(second.style.getPropertyValue("--window-x")) + 400);
  expect(first.dataset.held).toBeUndefined();
});

it("keeps the panel until the picture has faded in, then clears it", async () => {
  vi.useFakeTimers();
  const frame = frameAt(0);
  const [cover, later] = [new Image(), new Image()];
  frame.append(cover, later);
  void arrive(later);
  expect(frame.dataset.held).toBeUndefined();
  void arrive(cover);
  expect(frame.dataset.held).toBe("");
  await vi.advanceTimersByTimeAsync(500);
  expect(frame.dataset.held).toBeUndefined();
  expect(frame.dataset.arriving).toBe("");
  vi.advanceTimersByTime(1000);
  expect(frame.dataset.arriving).toBeUndefined();
});
