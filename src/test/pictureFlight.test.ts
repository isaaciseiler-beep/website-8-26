import { expect, it } from "vitest";
import { course } from "@/lib/pictureFlight";

it("starts and stops gently, and takes the same path back", () => {
  const [out, back] = [course(0, 0, 1), course(1, 0, 0)];
  expect([out.at(0), out.at(.5), out.at(1)]).toEqual([0, .5, 1]);
  expect([out.speedAt(0), out.speedAt(1)]).toEqual([0, 0]);
  for (const share of [.1, .3, .8]) expect(back.at(share)).toBeCloseTo(1 - out.at(share));
});

it("turns around midway from where it is, at the speed it has", () => {
  const out = course(0, 0, 1);
  const back = course(out.at(.4), out.speedAt(.4), 0);
  expect(back.at(0)).toBe(out.at(.4));
  expect(back.speedAt(0)).toBe(out.speedAt(.4));
  expect(back.at(1)).toBeCloseTo(0);
  expect(back.speedAt(1)).toBeCloseTo(0);
});
