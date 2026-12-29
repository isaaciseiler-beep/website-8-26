import { expect, it } from "vitest";
import { crateDistance, crateRecord, crateRest, crateTravel, sleevePose } from "@/lib/crateMotion";

it("repeats forever, in both directions", () => {
  expect([crateRecord(-3, 20), crateRecord(4.4, 20), crateRecord(41, 20)]).toEqual([17, 4, 1]);
  expect([crateDistance(0, 20, 20), crateDistance(0, 19, 20), crateDistance(19, 0, 20)]).toEqual([0, 1, -1]);
  expect(sleevePose(crateDistance(5, 6.01, 20)).visible).toBe(false);
});

it("comes to rest exactly on a record, and lands the same at any frame rate", () => {
  const run = (frame: number, seconds: number) => {
    let travel = { at: 0, speed: 0 };
    for (let count = Math.round(seconds / frame); count > 0; count--) travel = crateTravel(travel, 1, frame, false);
    return travel;
  };
  expect(run(1 / 60, 3)).toEqual({ at: 1, speed: 0 });
  expect(run(1 / 120, 0.2).at).toBeCloseTo(run(1 / 60, 0.2).at, 5);
});

it("carries on when thrown, within reason", () => {
  expect(crateRest(2.2, 0)).toBe(2);
  expect(crateRest(2.2, 6)).toBe(4);
  expect(crateRest(2, 500)).toBe(6);
});

it("moves a sleeve without a jump as it passes the front, and darkens it to nothing at the back", () => {
  const [before, after] = [sleevePose(0.0001), sleevePose(-0.0001)];
  for (const key of ["y", "scale", "dim"] as const) expect(after[key]).toBeCloseTo(before[key], 1);
  expect(sleevePose(-1).visible).toBe(false);
  expect(sleevePose(6.99).dim).toBeGreaterThan(0.99);
  expect(sleevePose(0).dim).toBe(0);
});
