import { expect, it } from "vitest";
import { layoutRoll, openWidth, photoAt, rollRest } from "@/lib/photoRoll";

const sizes = { width: 880, count: 10, slim: 24, gap: 3 };

it("fills the frame exactly, wherever it is", () => {
  for (let at = 0; at <= 9; at += .13) {
    const last = layoutRoll(at, sizes).at(-1)!;
    expect(last.x + last.width).toBeCloseTo(sizes.width, 6);
  }
  expect(layoutRoll(4, sizes)[4].width).toBe(openWidth(sizes));
});

it("opens the slice that is pointed at, and a still pointer stays on it", () => {
  for (const width of [366, 623, 880, 1200]) {
    const at = { ...sizes, width };
    for (let from = 0; from < 10; from++) for (let x = 1; x < width; x += 3) {
      const picked = photoAt(x, from, at);
      if (picked === null) continue;
      const seen = layoutRoll(from, at)[picked];
      expect(x >= seen.x && x <= seen.x + seen.width).toBe(true);
      expect(photoAt(x, picked, at)).toBe(picked);
    }
  }
});

it("ends a swipe on a photo, and a flick on the next one", () => {
  expect(rollRest(2.1, 0, 2, 10)).toBe(2);
  expect(rollRest(2.3, 0, 2, 10)).toBe(3);
  expect(rollRest(2.05, 2, 2, 10)).toBe(3);
  expect(rollRest(1.95, -2, 2, 10)).toBe(1);
  expect(rollRest(0, -3, 0, 10)).toBe(0);
});
