import { expect, it } from "vitest";
import { closedAim, layoutStrip, nearestSlot, openAim, spring, type StripSizes } from "@/lib/photoStripMotion";

const sizes: StripSizes = { step: 46, open: 630, count: 44 };
const FRAME = 800;

const gapsIn = (position: number, openness: Map<number, number>) => {
  const slots = layoutStrip(position, sizes, index => openness.get(index) ?? 0);
  expect(slots[0].x).toBeLessThan(-FRAME / 2);
  const last = slots[slots.length - 1];
  expect(last.x + sizes.step).toBeGreaterThan(FRAME / 2);
  return slots.slice(1).map((slot, i) => slot.x - slots[i].x - sizes.step - slots[i].openness * (sizes.open - sizes.step));
};

it("stays edge to edge through rapid, interrupted changes and a drifting strip", () => {
  let position = { value: 700, velocity: 0 };
  let aim = 700;
  let active: number | null = null;
  const openings = new Map<number, { value: number; velocity: number }>();
  const script = [16, 22, 17, null, 9, 10, 9, null, 24, 40, 2, null];
  for (let step = 0; step < 600; step += 1) {
    if (step % 9 === 0 && step / 9 < script.length) {
      const next = script[step / 9];
      const slot = nearestSlot(next ?? active ?? 0, position.value, sizes);
      aim = next === null ? closedAim(slot, sizes) : openAim(slot, sizes);
      active = next;
      if (next !== null && !openings.has(next)) openings.set(next, { value: 0, velocity: 0 });
    }
    const dt = step % 7 ? 1 / 60 : 1 / 20;
    openings.forEach((opening, key) => openings.set(key, spring(opening.value, opening.velocity, key === active ? 1 : 0, dt)));
    position = spring(position.value, position.velocity, aim, dt);
    const gaps = gapsIn(position.value, new Map([...openings].map(([key, opening]) => [key, opening.value])));
    expect(Math.max(...gaps.map(Math.abs))).toBeLessThan(1e-6);
  }
  expect(position.value).toBeCloseTo(aim, 1);
});

it("centers an open photo and repeats the ribbon without a seam", () => {
  const slot = nearestSlot(12, 560, sizes);
  const open = layoutStrip(openAim(slot, sizes), sizes, index => index === 12 ? 1 : 0).find(entry => entry.index === 12)!;
  expect(open.x).toBe(-315);
  const width = sizes.step * sizes.count;
  const key = (position: number) => layoutStrip(position, sizes, () => 0).map(entry => [entry.index, Math.round(entry.x * 100)]);
  expect(key(width + 123)).toEqual(key(123));
});

it("reaches the same place at any frame rate", () => {
  const run = (frames: number) => {
    let state = { value: 0, velocity: 40 };
    for (let i = 0; i < frames; i += 1) state = spring(state.value, state.velocity, 1, 0.5 / frames);
    return state.value;
  };
  expect(run(15)).toBeCloseTo(run(60), 8);
});
