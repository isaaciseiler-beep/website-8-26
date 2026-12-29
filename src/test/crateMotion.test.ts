import { expect, it } from "vitest";
import { crateDistance, crateEase, crateRecord, sleevePose } from "@/lib/crateMotion";

it("repeats forever, in both directions", () => {
  expect([crateRecord(-3, 20), crateRecord(4.4, 20), crateRecord(41, 20)]).toEqual([17, 4, 1]);
  expect([crateDistance(0, 20, 20), crateDistance(0, 19, 20), crateDistance(19, 0, 20)]).toEqual([0, 1, -1]);
  expect(sleevePose(crateDistance(5, 6.01, 20)).visible).toBe(false);
});

it("arrives exactly, at any frame rate", () => {
  expect(crateEase(0, 1, 5, 7)).toBe(1);
  expect(crateEase(crateEase(0, 1, 0.01, 7), 1, 0.01, 7)).toBeCloseTo(crateEase(0, 1, 0.02, 7));
});

it("moves a sleeve without a jump as it passes the front", () => {
  const [before, after] = [sleevePose(0.0001), sleevePose(-0.0001)];
  for (const key of ["y", "z", "tilt"] as const) expect(after[key]).toBeCloseTo(before[key], 1);
  expect(sleevePose(-1).visible).toBe(false);
  expect(sleevePose(10.99).opacity).toBeLessThan(0.01);
});
