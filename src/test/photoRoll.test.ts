import { expect, it } from "vitest";
import { PHOTOS } from "@/components/PhotoRoll";
import { albums } from "@/lib/photoAlbums";
import { ease, homeOf, layoutRoll, openAt, openWidth, photoAt, rollRest, rollSizes, driftOf } from "@/lib/photoRoll";

const sizes = { width: 880, count: 10, shown: 10, slim: 24, gap: 3 };

it("fills the frame exactly, wherever it is", () => {
  for (let at = 0; at <= 9; at += .13) {
    const last = layoutRoll(openAt(at, 10), sizes).at(-1)!;
    expect(last.x + last.width).toBeCloseTo(sizes.width, 6);
  }
  expect(layoutRoll(openAt(4, 10), sizes)[4].width).toBe(openWidth(sizes));
});

it("opens the slice that is pointed at, and a still pointer stays on it", () => {
  for (const width of [366, 623, 880, 1200]) {
    const at = { ...sizes, width };
    for (let from = 0; from < 10; from++) for (let x = 1; x < width; x += 3) {
      const picked = photoAt(x, from, at);
      if (picked === null) continue;
      const seen = layoutRoll(openAt(from, at.count), at)[picked];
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

it("opens one photo and closes one, wherever they are, and every window stays on its own picture", () => {
  let open = openAt(1, 10), speed = open.map(() => 0);
  const full = openWidth(sizes);
  for (let frame = 0; frame < 120; frame++) {
    // Sent elsewhere midway.
    const to = frame < 15 ? 7 : 3;
    const next = open.map((share, index) => ease(share, speed[index], index === to ? 1 : 0, 1 / 60));
    open = next.map(({ value }) => value);
    speed = next.map(({ speed }) => speed);
    expect(open.reduce((sum, share) => sum + share)).toBeCloseTo(1, 6);
    open.forEach((share, index) => { if (![1, 3, 7].includes(index)) expect(share).toBe(0); });
    const slots = layoutRoll(open, sizes);
    expect(slots[9].x + slots[9].width).toBeCloseTo(sizes.width, 6);
    slots.forEach(({ x, width }, index) => {
      const left = x - homeOf(index, sizes);
      expect(left).toBeGreaterThan(-.01);
      expect(left + width).toBeLessThan(full + .01);
    });
  }
  expect(open[3]).toBeCloseTo(1, 3);
});

it("shows one photo from every place", () => {
  expect(PHOTOS.map(({ folder }) => folder).sort()).toEqual(albums.map(({ folder }) => folder).sort());
});

it("fits them all on a wide screen, and drifts through them on a phone", () => {
  const wide = rollSizes(875, 19), phone = rollSizes(342, 19);
  expect(openWidth(wide)).toBeGreaterThan(wide.width * .6);
  expect(driftOf(openAt(18, 19), wide)).toBe(0);
  expect(openWidth(phone)).toBeGreaterThan(phone.width * .6);
  for (let at = 0; at <= 18; at++) {
    const slot = layoutRoll(openAt(at, 19), phone)[at], x = slot.x - driftOf(openAt(at, 19), phone);
    expect(x).toBeGreaterThan(-.01);
    expect(x + slot.width).toBeLessThan(phone.width + .01);
  }
});
