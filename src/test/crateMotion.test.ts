import { expect, it } from "vitest";
import { crateDistance, crateRecord, crateRest, crateTravel, PITCH, sleevePose } from "@/lib/crateMotion";

it("repeats forever, in both directions", () => {
  expect([crateRecord(-3, 20), crateRecord(4.4, 20), crateRecord(41, 20)]).toEqual([17, 4, 1]);
  expect([crateDistance(0, 20, 20), crateDistance(0, 19, 20), crateDistance(19, 0, 20)]).toEqual([0, 1, -1]);
  expect(sleevePose(crateDistance(5, 14, 20)).visible).toBe(false);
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

it("keeps the same space between sleeves the whole way across", () => {
  const edge = (distance: number, side: number) => sleevePose(distance).x + side * sleevePose(distance).scale / 2;
  for (let moved = 0; moved <= 1; moved += 0.1) for (const at of [-2, -1, 0, 1]) {
    expect(edge(at + 1 - moved, -1) - edge(at - moved, 1)).toBeCloseTo(0.045, 5);
  }
  expect(sleevePose(1).x).toBeCloseTo(PITCH, 5);
  expect(sleevePose(0)).toMatchObject({ x: 0, scale: 1, dim: 0, visible: true });
});
