import { expect, it } from "vitest";
import { layoutRoll, openWidth, rollAt, rollRest } from "@/lib/photoRoll";

const sizes = { width: 880, count: 10, slim: 24, gap: 3 };

it("fills the frame exactly, wherever it is", () => {
  for (let at = 0; at <= 9; at += .13) {
    const last = layoutRoll(at, sizes).at(-1)!;
    expect(last.x + last.width).toBeCloseTo(sizes.width, 6);
  }
  expect(layoutRoll(4, sizes)[4].width).toBe(openWidth(sizes));
});

it("always opens the photo under the pointer", () => {
  for (let x = 1; x < sizes.width; x += 7) {
    const slots = layoutRoll(rollAt(x, sizes), sizes);
    const widest = slots.reduce((a, b) => b.width > a.width ? b : a);
    if (widest.open > .95) expect(x >= widest.x && x <= widest.x + widest.width).toBe(true);
  }
});

it("ends a swipe on a photo, and a flick on the next one", () => {
  expect(rollRest(2.1, 0, 2, 10)).toBe(2);
  expect(rollRest(2.3, 0, 2, 10)).toBe(3);
  expect(rollRest(2.05, 2, 2, 10)).toBe(3);
  expect(rollRest(1.95, -2, 2, 10)).toBe(1);
  expect(rollRest(0, -3, 0, 10)).toBe(0);
});
