import { expect, it } from "vitest";
import { crateEase, crateStop, sleevePose } from "@/lib/crateMotion";

it("rests on a record and stops at both ends", () => {
  expect([crateStop(-3, 20), crateStop(4.4, 20), crateStop(99, 20)]).toEqual([0, 4, 19]);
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
