import { expect, it } from "vitest";
import { PHOTOS } from "@/components/PhotoRoll";
import { albums } from "@/lib/photoAlbums";
import { fadeNames, openAt } from "@/lib/photoFade";
import { driftOf, homeOf, keepOpening, layoutRoll, openNow, openWidth, paceFor, photoAt, rollRest, rollSizes, startOpening, waitFor } from "@/lib/photoRoll";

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
      const shares = openAt(picked, 19), slot = layoutRoll(shares, at)[picked], left = slot.x - driftOf(shares, at);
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

/** Runs the row the way the page does. `changes` are the frames at which another photo is chosen. */
const run = (start: number, frames: number, changes: Record<number, number>) => {
  let opening = { ...startOpening(openAt(start, 19), start), left: 0 };
  return Array.from({ length: frames }, (_, frame) => {
    if (frame in changes) opening = startOpening(openNow(opening), changes[frame], paceFor(opening, changes[frame]));
    const before = openNow(opening);
    opening = keepOpening(opening, 1 / 60);
    return { before, shares: openNow(opening), to: opening.to };
  });
};

it("only ever grows one photo, without a jump, also when another is chosen midway", () => {
  const at = rollSizes(875, 19), full = openWidth(at);
  for (const changes of [{ 0: 5 }, { 0: 18 }, { 0: 5, 9: 6 }, { 0: 5, 12: 2 }, { 0: 9, 10: 3, 20: 15, 26: 9 }]) {
    let last = openAt(2, 19);
    const steps = run(2, 120, changes);
    steps.forEach(({ before, shares, to }) => {
      before.forEach((share, index) => expect(share).toBeCloseTo(last[index], 9));
      shares.forEach((share, index) => { if (index === to) expect(share).toBeGreaterThanOrEqual(last[index] - 1e-9); else expect(share).toBeLessThanOrEqual(last[index] + 1e-9); });
      expect(shares.reduce((sum, share) => sum + share)).toBeCloseTo(1, 9);
      const slots = layoutRoll(shares, at);
      expect(slots[18].x + slots[18].width).toBeCloseTo(at.width, 6);
      // Every window stays on its own picture.
      slots.forEach(({ x, width }, index) => { const left = x - homeOf(index, at); expect(left).toBeGreaterThan(-.01); expect(left + width).toBeLessThan(full + .01); });
      last = shares;
    });
    expect(last[steps.at(-1)!.to]).toBeCloseTo(1, 3);
  }
});

it("starts softly, is nearly open after 0.6 seconds, and never bounces", () => {
  const open = run(2, 60, { 0: 3 }).map(({ shares }) => shares[3]);
  expect(open[2]).toBeLessThan(.06);
  expect(open[35]).toBeGreaterThan(.97);
  expect(Math.max(...open)).toBeLessThanOrEqual(1);
  // It slows down for longer than it speeds up.
  const steps = open.map((share, index) => share - (open[index - 1] ?? 0));
  expect(steps.indexOf(Math.max(...steps))).toBeLessThan(12);
});

it("waits for the pointer to rest, and longer while a photo is opening", () => {
  const opening = startOpening(openAt(2, 19), 3);
  expect(waitFor({ ...opening, left: 0 })).toBe(80);
  expect(waitFor(opening)).toBeGreaterThan(120);
});

it("never leaves the name line blank, even when names change midway", () => {
  let fade = { lead: openAt(0, 19), shown: openAt(0, 19) };
  for (let frame = 0; frame < 120; frame++) {
    fade = fadeNames(fade, Math.min(5, Math.floor(frame / 8)), 1 / 60);
    expect(fade.shown.reduce((sum, share) => sum + share)).toBeCloseTo(1, 6);
  }
  expect(fade.shown[5]).toBeCloseTo(1, 2);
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
