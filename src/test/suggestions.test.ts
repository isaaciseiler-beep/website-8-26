import { describe, expect, it } from "vitest";
import { HEADINGS } from "@/lib/aiIndexFindings";
import { hiddenProjectIds, projectItems } from "@/lib/siteContent";
import { OPENING } from "@/lib/aboutTalk";
import { partOnScreen, ROWS } from "@/lib/suggestionPlace";
import { ABOUT_SETS, followUp, HOME_SETS, projectSets, WORK_SETS } from "@/lib/suggestions";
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
        // The bio is the one answer in Isaac's own voice.
        if (ask !== OPENING.ask) expect(text.replace(/“[^”]*”/g, "")).not.toMatch(/\b(?:I|my|he|him|his|she|her)\b|undefined|NaN/);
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
  expect(partOnScreen([100, 300], 800, 3000, 0)).toBe(0);
});

describe("the one question after an answer", () => {
  type Lines = Parameters<typeof followUp>[0];
  /** Taps every question offered until there is none. */
  const through = (thread: Lines, page?: string) => {
    const asked: string[] = [];
    for (let next = followUp(thread, page); next && asked.length < 200; next = followUp(thread, page)) {
      asked.push(next.ask);
      thread = [...thread, { from: "visitor", text: next.ask }, { from: "site", text: next.text, card: next.card }];
    }
    return asked;
  };
  const home = HOME_SETS[1].ready[0];
  const start: Lines = [{ from: "visitor", text: home.ask }, { from: "site", text: home.text, card: home.card }];

  it("stays with the project, then moves on, never repeats itself, and ends", () => {
    const next = followUp(start)!;
    expect(next.card?.url).toBe(home.card!.url);
    const asked = through(start);
    expect(asked).not.toContain(home.ask);
    expect(new Set(asked).size).toBe(asked.length);
    expect(asked.length).toBeGreaterThan(6);
    expect(asked.length).toBeLessThan(40);
    for (const ask of asked) { expect(ask).toMatch(/Isaac/); expect(ask.split(" ").length).toBeLessThanOrEqual(7); }
  });
  it("keeps to the page's own project first, and follows the link of an answer the AI wrote", () => {
    const page = projectItems.find(({ id }) => projectSets(id) && !hiddenProjectIds.has(id))!.id;
    const own = projectSets(page)!.flatMap(({ ready }) => ready.map(({ ask }) => ask));
    expect(through([{ from: "visitor", text: "Hello" }, { from: "site", text: "Hi." }], page).slice(0, own.length)).toEqual(own);
    expect(followUp([{ from: "visitor", text: "Tell me more" }, { from: "site", text: "Words.", card: home.card }])?.card?.url).toBe(home.card!.url);
  });
});
