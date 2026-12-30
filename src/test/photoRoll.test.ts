import { expect, it } from "vitest";
import { PHOTOS } from "@/components/PhotoRoll";
import { albums } from "@/lib/photoAlbums";
import { fadeNames, openAt } from "@/lib/photoFade";
import { driftOf, glide, homeOf, layoutRoll, letGo, nameAt, openWidth, photoAt, rollRest, rollSizes, widen } from "@/lib/photoRoll";

const sizes = { width: 880, count: 10, shown: 10, slim: 24, gap: 3 };

it("fills the frame exactly, wherever it is", () => {
  for (let at = 0; at <= 9; at += .13) {
    const last = layoutRoll(openAt(at, 10), sizes).at(-1)!;
    expect(last.x + last.width).toBeCloseTo(sizes.width, 6);
  }
  expect(layoutRoll(openAt(4, 10), sizes)[4].width).toBe(openWidth(sizes));
});

it("opens the photo for wherever the pointer is, always under the pointer", () => {
  for (const width of [342, 623, 875, 1200]) {
    const at = rollSizes(width, 19);
    for (let from = 0; from < 19; from++) for (let x = 0; x <= width; x += 3) {
      const picked = photoAt(x, from, at);
      const shares = openAt(picked, 19), slot = layoutRoll(widen(shares, 0, at), at)[picked], left = slot.x - driftOf(shares, at);
      expect(x).toBeGreaterThanOrEqual(left - .01);
      expect(x).toBeLessThanOrEqual(left + slot.width + .01);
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

/** Runs the row the way the page does, sending it to `to(frame)`. */
const run = (from: number, frames: number, to: (frame: number) => number) => {
  let motion = { at: from, speed: 0, open: openAt(from, 19) }, name = from;
  return Array.from({ length: frames }, (_, frame) => {
    motion = glide(motion, to(frame), 1 / 60);
    const { at, speed, open: shares } = motion;
    name = nameAt(name, shares);
    return { at, speed, name, shares };
  });
};

it("trades room between two neighbors only, and never overshoots", () => {
  const steps = run(4, 90, () => 5);
  steps.forEach(({ at, shares }, frame) => {
    shares.forEach((share, index) => { if (index !== 4 && index !== 5) expect(share).toBe(0); });
    expect(at).toBeGreaterThanOrEqual(frame ? steps[frame - 1].at : 4);
    expect(at).toBeLessThanOrEqual(5);
  });
  expect(steps.at(-1)!.shares[5]).toBeCloseTo(1, 2);
});

it("crosses the row in one glide that flashes no photo, and every window stays on its own picture", () => {
  const at = rollSizes(875, 19), full = openWidth(at);
  for (const to of [() => 18, (frame: number) => frame < 15 ? 18 : 3]) {
    const steps = run(0, 120, to);
    steps.forEach(({ shares, speed }, frame) => {
      expect(shares.reduce((sum, share) => sum + share)).toBeCloseTo(1, 6);
      // No photo gains or loses more than a fifth of the frame between two frames of the screen.
      if (frame) shares.forEach((share, index) => expect(Math.abs(share - steps[frame - 1].shares[index])).toBeLessThan(.2));
      const slots = layoutRoll(widen(shares, speed, at), at);
      expect(slots[18].x + slots[18].width).toBeCloseTo(at.width, 6);
      slots.forEach(({ x, width }, index) => {
        const left = x - homeOf(index, at);
        expect(left).toBeGreaterThan(-.01);
        expect(left + width).toBeLessThan(full + .01);
      });
    });
    expect(steps.at(-1)!.shares[to(119)]).toBeCloseTo(1, 3);
  }
});

it("lets go at the speed of the finger, and stops on the photo", () => {
  for (const [from, speed, to] of [[2.3, 2, 3], [2.3, 9, 3], [2.9, 9, 3], [2.7, -4, 2], [2.2, 0, 2]]) {
    let motion = letGo(from, speed, to, 19), last = Math.abs(from - to);
    for (let frame = 0; frame < 90; frame++) {
      motion = glide(motion, to, 1 / 60);
      const left = 1 - motion.open[to];
      expect(left).toBeLessThanOrEqual(last + 1e-9);
      motion.open.forEach((share, index) => { if (index !== to && index !== to + Math.sign(from - to)) expect(share).toBeCloseTo(0, 9); });
      last = left;
    }
    expect(last).toBeLessThan(.001);
  }
});

it("names where a quick sweep ends, and nothing it passes", () => {
  expect([...new Set(run(0, 120, () => 14).map(({ name }) => name))]).toEqual([0, 14]);
  expect([...new Set(run(0, 120, frame => Math.min(16, Math.floor(frame / 3))).map(({ name }) => name))]).toEqual([0, 16]);
  expect([...new Set(run(4, 90, () => 5).map(({ name }) => name))]).toEqual([4, 5]);
});

it("never leaves the name line blank, even when names change midway", () => {
  let fade = { lead: openAt(0, 19), shown: openAt(0, 19) };
  for (let frame = 0; frame < 120; frame++) {
    fade = fadeNames(fade, Math.min(5, Math.floor(frame / 8)), 1 / 60);
    expect(fade.shown.reduce((sum, share) => sum + share)).toBeCloseTo(1, 6);
  }
  expect(fade.shown[5]).toBeCloseTo(1, 2);
});

it("eases the slices down beside the open photo, and evens out while it passes many", () => {
  const at = rollSizes(875, 19), widths = (shares: number[], speed: number) => layoutRoll(widen(shares, speed, at), at).map(({ width }) => width);
  const rest = widths(openAt(9, 19), 0);
  expect(rest[9]).toBeGreaterThan(at.width * .6);
  for (let away = 1; away < 9; away++) for (const side of [-1, 1]) expect(rest[9 + side * away]).toBeLessThanOrEqual(rest[9 + side * (away - 1)]);
  expect(Math.max(...widths(openAt(9, 19), 30))).toBeLessThan(at.width * .15);
  for (const speed of [0, 9, 30]) for (const place of [0, .4, 9.5, 18]) expect(widen(openAt(place, 19), speed, at).reduce((sum, share) => sum + share)).toBeCloseTo(1, 9);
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
    const slot = layoutRoll(widen(openAt(at, 19), 0, phone), phone)[at], x = slot.x - driftOf(openAt(at, 19), phone);
    // Whole slices from edge to edge.
    const slots = layoutRoll(widen(openAt(at, 19), 0, phone), phone), drift = driftOf(openAt(at, 19), phone);
    expect(slots.some(({ x }) => Math.abs(x - drift) < .01)).toBe(true);
    expect(slots.some(({ x, width }) => Math.abs(x + width - drift - phone.width) < .01)).toBe(true);
    expect(x).toBeGreaterThan(-.01);
    expect(x + slot.width).toBeLessThan(phone.width + .01);
  }
});
