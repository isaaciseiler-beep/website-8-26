import { expect, it } from "vitest";
import { around, edgeCut, moveEdge, pileOpacity, swipeGoes } from "@/lib/photoStill";

it("blends any number of photos without letting the page through", () => {
  const shares = [0, .2, .5, 0, .3], opacity = pileOpacity(shares);
  // Lay them down one by one and see how much of each is left.
  const seen = opacity.map((value, index) => opacity.slice(index + 1).reduce((left, above) => left * (1 - above), value));
  seen.forEach((value, index) => expect(value).toBeCloseTo(shares[index], 9));
  expect(pileOpacity([0, 1, 0])).toEqual([0, 1, 0]);
});

it("uncovers a photo without overshooting, also when it turns around", () => {
  let edge = { lead: 0, shown: 0 }, last = 0;
  for (let frame = 0; frame < 80; frame++) { edge = moveEdge(edge, 1, 1 / 60); expect(edge.shown).toBeGreaterThanOrEqual(last); expect(edge.shown).toBeLessThanOrEqual(1); last = edge.shown; }
  expect(edge.shown).toBeGreaterThan(.999);
  edge = { lead: .5, shown: .3 };
  for (let frame = 0; frame < 80; frame++) { edge = moveEdge(edge, 0, 1 / 60); expect(edge.shown).toBeGreaterThanOrEqual(0); }
  expect(edge.shown).toBeLessThan(.001);
});

it("cuts the arriving photo at the edge", () => {
  expect(edgeCut(.25, true, 800)).toEqual([0, 600]);
  expect(edgeCut(.25, false, 800)).toEqual([600, 0]);
});

it("finishes a swipe or takes it back, and goes round the end", () => {
  expect(swipeGoes(.3, 0)).toBe(true);
  expect(swipeGoes(.1, 0)).toBe(false);
  expect(swipeGoes(.1, 2)).toBe(true);
  expect(swipeGoes(.8, -2)).toBe(false);
  expect(around(-1, 19)).toBe(18);
  expect(around(19, 19)).toBe(0);
});
