import { describe, expect, it } from "vitest";
import { HEADINGS } from "@/lib/aiIndexFindings";
import { hiddenProjectIds, projectItems } from "@/lib/siteContent";
import { partOnScreen, ROWS } from "@/lib/suggestionPlace";
import { ABOUT_SETS, HOME_SETS, projectSets, WORK_SETS } from "@/lib/suggestions";
import { slugify } from "@/pages/project/ProjectLayout";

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

it("counts parts past the middle, and reaches the last one at the foot of the page", () => {
  expect(partOnScreen([1000, 2000], 800, 3000)).toBe(0);
  expect(partOnScreen([400, 2000], 800, 3000)).toBe(1);
  expect(partOnScreen([-500, 680], 800, 0)).toBe(2);
  expect(partOnScreen([Infinity], 800, 0)).toBe(0);
});
