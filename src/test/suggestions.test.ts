import { describe, expect, it } from "vitest";
import { HEADINGS } from "@/lib/aiIndexFindings";
import { hiddenProjectIds, projectItems } from "@/lib/siteContent";
import { partOnScreen, ROWS } from "@/lib/suggestionPlace";
import { READY } from "@/lib/aboutTalk";
import { followUp, followUps, MAP } from "@/lib/followUp";
import { ABOUT_SETS, ASKED_PROJECTS, byAsk, HOME_SETS, projectAsks, projectSets, WORK_SETS } from "@/lib/suggestions";
import { slugify } from "@/pages/project/ProjectLayout";

describe("the questions above the chat box", () => {
  const projects = projectItems.filter(({ id }) => !hiddenProjectIds.has(id));
  it("has three for every part, each short, different and written without speaking as Isaac", () => {
    for (const sets of [HOME_SETS, WORK_SETS, ABOUT_SETS, ...projects.map(({ id }) => projectSets(id)!)]) {
      const asked = sets.flatMap(({ ready }) => { expect(ready).toHaveLength(ROWS); return ready; });
      expect(new Set(asked.map(({ ask }) => ask)).size).toBe(asked.length);
      for (const { ask, text } of [...asked, ...ASKED_PROJECTS.flatMap(projectAsks)]) {
        expect(ask.split(" ").length, ask).toBeLessThanOrEqual(8);
        expect(ask).toMatch(/Isaac/);
        expect(`${ask} ${text}`).not.toMatch(/hillary|scholten/i);
        expect(ask).toMatch(/\?$/);
        expect(text.replace(/“[^”]*”/g, "")).not.toMatch(/\b(?:I|my|she|her)\b|undefined|NaN/);
      }
    }
  });
  it("names its subject, so it makes sense to someone who sees only the question", () => {
    for (const { ask } of ASKED_PROJECTS.flatMap(projectAsks)) {
      expect(ask).not.toMatch(/\b(?:the (?:story|sessions|report|rebrand|campaign|data)|about (?:revenue|funding|platforms)|early hunches)\b/i);
      expect(byAsk(ask)?.ask).toBe(ask);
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
  const CONGRESS = "congressional-office-setup-100-day-report";
  const said = (ask: string): Lines => { const { text, card, view } = byAsk(ask); return [{ from: "visitor", text: ask }, { from: "site", text, card, view }]; };
  /** Taps every question offered until there is none. */
  const through = (thread: Lines, page?: string) => {
    const asked: string[] = [];
    for (let next = followUp(thread, page); next && asked.length < 200; next = followUp(thread, page)) {
      asked.push(next.ask);
      thread = [...thread, { from: "visitor", text: next.ask }, { from: "site", text: next.text, card: next.card, view: next.view }];
    }
    return asked;
  };
  const own = (id: string) => projectAsks(id).map(({ ask }) => ask);

  it("knows every question on its map, and has somewhere to go from each one", () => {
    for (const [ask, next] of [...Object.entries(MAP.NEXT), ...Object.entries(MAP.TOLD)]) {
      for (const one of [ask, ...next]) if (one !== "What other jobs has Isaac had?") expect(MAP.knows(one), one).toBe(true);
      expect(next).not.toContain(ask);
    }
    for (const id of ASKED_PROJECTS) { for (const ask of own(id)) expect(MAP.NEXT[ask]?.length, ask).toBeGreaterThan(0); expect(MAP.BRIDGES[id].every(MAP.knows)).toBe(true); }
  });
  it("goes deeper into the press after two press questions, and leaves only when Congress has run out", () => {
    for (const page of [CONGRESS, undefined]) {
      const thread = [...said("Who covered Isaac’s child labor story?"), ...said("What national press did Isaac secure?")];
      const asked = through(thread, page);
      expect(asked[0]).toBe("How did Isaac build a House press network?");
      const inside = asked.map(ask => own(CONGRESS).includes(ask));
      expect(inside.indexOf(false)).toBeGreaterThan(8);
      expect(inside.lastIndexOf(true)).toBeLessThan(inside.indexOf(false));
      expect(asked[inside.indexOf(false)]).toBe("What did local journalists tell Isaac?");
    }
  });
  it("never repeats itself from any start, and ends", () => {
    for (const ask of ASKED_PROJECTS.flatMap(own)) {
      const asked = through(said(ask));
      expect(asked).not.toContain(ask);
      expect(new Set(asked).size).toBe(asked.length);
      expect(asked.length).toBeLessThan(120);
    }
  });
  it("follows what the AI said in its own words", () => {
    expect(followUp([{ from: "visitor", text: "Was the bill bipartisan?" }, { from: "site", text: "Yes, a bipartisan bill to raise penalties for child labor violations." }])?.ask).toBe("How did Isaac work with the other party?");
    // A link says which project it was. Without one, the words do. With neither, the page's own general questions come.
    const typed = (ask: string, text: string, id?: string) => followUps([{ from: "visitor", text: ask }, { from: "site", text, card: id ? { url: `/projects/${id}`, title: "", site: "Work" } : undefined }], 3, { also: READY }).map(one => one.ask);
    expect(typed("whats the most significant coverage he secured", "The child labor story, which The New York Times and Reuters covered.", CONGRESS).every(ask => own(CONGRESS).includes(ask))).toBe(true);
    expect(typed("can he teach", "He led six sessions for educators in Taiwan on using AI for lessons and feedback.").every(ask => own("fulbright-focus-group-sponsored-by-openai").includes(ask))).toBe(true);
    expect(typed("where did he go to school", "Washington University in St. Louis, where he studied sociology.")[0]).toBe("What was Isaac’s honors thesis about?");
    // Found in the live test: a passing mention, outlets the answer already listed, and a broad question.
    const TAIWAN = "fulbright-focus-group-sponsored-by-openai";
    expect(typed("does he speak mandarin", "No idea, but he did spend a Fulbright year in Taiwan.")[0]).toBe("How did Isaac teach AI in Taiwan?");
    for (const text of ["The child labor story. The New York Times, Reuters, Bloomberg Law, Slate and MSNBC covered it.", "The child labor story in West Michigan, picked up by The New York Times and Reuters."]) {
      const asks = typed("whats the most significant coverage he secured", text, CONGRESS);
      expect(asks).toHaveLength(3);
      expect(asks).not.toContain("What national press did Isaac secure?");
      expect(asks).not.toContain("Who covered Isaac’s child labor story?");
    }
    for (const text of ["Probably the Taiwan program. He built an AI workshop from the questions educators asked most, for a conference with more than 250 attendees.", "The Taiwan AI program: six sessions for educators, and OpenAI published nine use cases."])
      expect(typed("what's his best project and why", text, TAIWAN)).toEqual(["Who joined Isaac’s AI sessions in Taiwan?", "How did Isaac pitch OpenAI on Taiwan?", "How did Isaac adapt his AI sessions?"]);
    expect(typed("who is he voting for", "That’s not something I can speak to.")).toEqual(READY.slice(0, 3).map(({ ask }) => ask));
    expect(typed("what’s the weather", "I only know about Isaac.")).toEqual(READY.slice(0, 3).map(({ ask }) => ask));
    expect(own(CONGRESS)).toContain(followUp([{ from: "visitor", text: "Hello" }, { from: "site", text: "Hi." }], CONGRESS)?.ask);
  });
});
