import { expect, it } from "vitest";
import { crateDistance, crateRecord, crateRest, createWheelReader, GAP, glideAt, sleevePose, startGlide } from "@/lib/crateMotion";

it("repeats forever, in both directions", () => {
  expect([crateRecord(-3, 20), crateRecord(4.4, 20), crateRecord(41, 20)]).toEqual([17, 4, 1]);
  expect([crateDistance(0, 20, 20), crateDistance(0, 19, 20), crateDistance(19, 0, 20)]).toEqual([0, 1, -1]);
  expect(sleevePose(crateDistance(5, 14, 20), 280).visible).toBe(false);
});

it("lands in one move that never passes its mark or turns back", () => {
  for (const [from, to, speed] of [[0, 1, 0], [0.4, 1, 3], [0.9, 1, 40], [0.2, 4, 12], [2.3, 2, -1], [1, 0, 0]]) {
    const glide = startGlide(from, to, speed);
    expect(glide.time).toBeLessThanOrEqual(0.72);
    let before = from;
    for (let time = 0; time <= 1; time += 0.008) {
      const { at } = glideAt(glide, time);
      expect((at - before) * Math.sign(to - from)).toBeGreaterThanOrEqual(-1e-9);
      expect((to - at) * Math.sign(to - from)).toBeGreaterThanOrEqual(-1e-9);
      before = at;
    }
    expect(glideAt(glide, 1)).toEqual({ at: to, speed: 0, done: true });
  }
});

it("moves one cover on a light push, several on a hard one, and never slides back", () => {
  expect(crateRest(2.05, 0, 2)).toBe(2);
  expect(crateRest(2.15, 0, 2)).toBe(3);
  expect(crateRest(2.2, 1.5, 2)).toBe(3);
  expect(crateRest(1.8, -1.5, 2)).toBe(1);
  expect(crateRest(2.4, 14, 2)).toBe(5);
  expect(crateRest(2, 500, 2)).toBe(6);
});

/** A Mac trackpad: the hand, then the momentum it sends for most of a second after. */
const swipe = (hand: number[], y = 0) => {
  const deltas = [...hand];
  for (let size = hand[hand.length - 1]; Math.abs(size) > 0.6; size *= 0.93) deltas.push(size);
  return deltas.map(x => [x, y * x] as const);
};
const read = (events: (readonly [number, number])[], reader = createWheelReader(), start = 0) => events.map(([x, y], index) => reader.read(x, y, start + index * 12));

it("lets go once per swipe, and leaves out the momentum that follows", () => {
  const moves = read(swipe([4, 12, 24, 34, 38]));
  expect(moves.filter(({ kind }) => kind === "release")).toHaveLength(1);
  const at = moves.findIndex(({ kind }) => kind === "release");
  expect(at).toBeLessThan(10);
  expect(moves.slice(at + 1).every(({ kind }) => kind === "hold")).toBe(true);
  // A second swipe during the first one's momentum counts.
  const reader = createWheelReader();
  read(swipe([4, 20, 40]).slice(0, 20), reader);
  expect(read(swipe([18, 34, 44]), reader, 240)[0].kind).toBe("begin");
});

it("keeps one direction for the whole swipe", () => {
  expect(read(swipe([20, 30, 40], 0.4)).some(({ kind }) => kind === "page")).toBe(false);
  // Drifting downward halfway doesn't hand a sideways swipe to the page.
  expect(read([[20, 2], [24, 4], [10, 14], [6, 12]]).some(({ kind }) => kind === "page")).toBe(false);
  expect(read([[1, 20], [4, 30], [8, 20], [5, 9]]).every(({ kind }) => kind === "page")).toBe(true);
});

it("keeps every cover the same size and the same hairline apart", () => {
  for (const at of [-2, -1, 0, 1, 1.4]) expect(sleevePose(at + 1, 280).x - sleevePose(at, 280).x).toBeCloseTo(280 + GAP, 5);
  expect(sleevePose(0, 280)).toEqual({ visible: true, x: 0 });
});
