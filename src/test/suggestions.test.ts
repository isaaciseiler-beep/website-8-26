import { describe, expect, it } from "vitest";
import { HEADINGS } from "@/lib/aiIndexFindings";
import { hiddenProjectIds, projectItems } from "@/lib/siteContent";
import { placeOf, REACH, type Roll, ROWS, rowTurn, scrollRoll, startRoll, stepRoll } from "@/lib/suggestionRoll";
import { ABOUT_SETS, HOME_SETS, projectSets, WORK_SETS } from "@/lib/suggestions";
import { slugify } from "@/pages/project/ProjectLayout";

const FRAME = 16;
/** Scrolls through these places, one a frame, then lets go. Returns every pair of sets that was on screen. */
const play = (roll: Roll, places: number[], after = 120) => {
  const seen: string[] = [];
  let now = roll.scrolled;
  for (let frame = 0; frame < places.length + after; frame += 1) {
    now += FRAME;
    if (frame < places.length) scrollRoll(roll, places[frame], now);
    stepRoll(roll, now, FRAME / 1000);
    const pair = `${roll.from}${roll.to}`;
    if (seen.at(-1) !== pair) seen.push(pair);
  }
  return seen;
};
const ramp = (from: number, to: number, frames: number) => Array.from({ length: frames }, (_, index) => from + (to - from) * (index + 1) / frames);

describe("the questions above the chat box", () => {
  const projects = projectItems.filter(({ id }) => !hiddenProjectIds.has(id));
  it("has three for every part, each short, different and written without speaking as Isaac", () => {
    for (const sets of [HOME_SETS, WORK_SETS, ABOUT_SETS, ...projects.map(({ id }) => projectSets(id)!)]) {
      const asked = sets.flatMap(({ ready }) => { expect(ready).toHaveLength(ROWS); return ready; });
      expect(new Set(asked.map(({ ask }) => ask)).size).toBe(asked.length);
      for (const { ask, text } of asked) {
        expect(ask.split(" ").length, ask).toBeLessThanOrEqual(7);
        expect(ask).toMatch(/Isaac/);
        expect(`${ask} ${text}`).not.toMatch(/hillary|scholten/i);
        expect(ask).toMatch(/\?$/);
        expect(text.replace(/“[^”]*”/g, "")).not.toMatch(/\b(?:I|my|he|him|his|she|her)\b|undefined|NaN/);
      }
    }
  });
  it("points at sections that are really on the page, in order", () => {
    for (const { id, sections } of projects) {
      const headings = (id === "artificial-intelligence-in-state-government-index" ? HEADINGS : sections.map(({ heading }) => heading)).map(heading => `#${slugify(heading)}`);
      const at = projectSets(id)!.slice(1).map(({ part }) => headings.indexOf(part!));
      expect(at).not.toContain(-1);
      expect(at).toEqual([...at].sort((a, b) => a - b));
    }
  });
});

describe("how they change", () => {
  it("counts parts past the middle, and reaches the last one at the foot of the page", () => {
    expect(placeOf([1000, 2000], 800, 3000)).toBe(0);
    expect(placeOf([400, 2000], 800, 3000)).toBe(.5);
    expect(placeOf([400 - REACH, 2000], 800, 3000)).toBe(1);
    expect(placeOf([-500, 680], 800, 0)).toBe(2);
    expect(placeOf([Infinity], 800, 0)).toBe(0);
  });
  it("moves with a slow scroll, forward and back, and finishes when the scroll stops", () => {
    const roll = startRoll(0);
    play(roll, ramp(0, .5, 60), 0);
    expect(roll.part).toBeGreaterThan(.3);
    expect(roll.part).toBeLessThan(.6);
    play(roll, ramp(.5, .1, 60), 0);
    expect(roll.part).toBeLessThan(.25);
    play(roll, ramp(.1, .7, 60));
    expect(roll).toMatchObject({ from: 1, to: 1, part: 0 });
    // It had already finished, so carrying on doesn't rewind it.
    expect(play(roll, ramp(.7, 1, 20))).toEqual(["11"]);
  });
  it("skips to where a fast scroll lands", () => {
    const roll = startRoll(0);
    const seen = play(roll, ramp(0, 4, 5));
    expect(seen.length).toBeLessThanOrEqual(4);
    expect(seen).not.toContain("23");
    expect(roll).toMatchObject({ from: 4, to: 4 });
  });
  it("never jumps between frames, whatever the scroll does", () => {
    const roll = startRoll(0);
    let now = 0;
    let before = [0, 0, 0];
    let pair = "00";
    for (let frame = 0; frame < 2000; frame += 1) {
      now += FRAME;
      if (frame % 90 < 50) scrollRoll(roll, 2 + 2 * Math.sin(frame / (7 + frame % 13)), now);
      stepRoll(roll, now, FRAME / 1000);
      const turns = [0, 1, 2].map(row => rowTurn(roll, row));
      const next = `${roll.from}${roll.to}`;
      if (next === pair) turns.forEach((turn, row) => expect(Math.abs(turn - before[row])).toBeLessThan(.35));
      before = turns;
      pair = next;
    }
  });
  it("leads with the lowest row on the way down", () => {
    const roll: Roll = { ...startRoll(0), to: 1, part: .5 };
    expect(rowTurn(roll, 2)).toBeGreaterThan(rowTurn(roll, 1));
    expect(rowTurn(roll, 1)).toBeGreaterThan(rowTurn(roll, 0));
  });
});
