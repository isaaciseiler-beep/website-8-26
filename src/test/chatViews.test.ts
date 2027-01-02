// @vitest-environment node
import { expect, it } from "vitest";
import { ownWords, asksForView, buildBriefAnswer, chatInstructions, isUnknown } from "../../server/brief";
import { curly } from "../../server/chat-manner";
import { getKnowledgeChunks } from "../../server/knowledge";
import { holdsUp, planLocal } from "@/lib/localNotes";

const COVERAGE = "whats the most significant coverage he secured";
const local = (question: string) => planLocal([{ role: "user", content: question }]);
const said = (question: string) => { const plan = local(question); return "reply" in plan ? plan.reply.message : ""; };

it.each([
  [COVERAGE, /child labor/],
  ["what's his best project and why", /Taiwan/],
  ["what was the hardest job he had", /congressional office/],
  ["why does the state AI index matter", /68%.*30%/],
  ["is he more of a policy person or a tech person", /overlap/],
  ["what makes him different from other people in AI", /mix/],
  ["which project should I read if I only have five minutes", /Taiwan/],
])("takes a view without the big AI: %s", (question, view) => {
  expect(asksForView(question)).toBe(true);
  expect(said(question)).toMatch(view);
  const { answer } = buildBriefAnswer(question, "general");
  expect(answer).toMatch(view);
  expect(answer.length).toBeLessThanOrEqual(320);
  // Every name and number in a view is on the site.
  const site = getKnowledgeChunks().map(({ title, content }) => `${title} ${content}`).join(" ");
  expect(holdsUp(answer, `${site} 56 30% 68%`), answer).toBe(true);
});

it("still makes nothing up", () => {
  for (const question of ["what's his favorite food", "what is isaac's biggest challenge"]) expect(isUnknown(said(question)), question).toBe(true);
  expect(said("who is he voting for")).not.toMatch(/democrat|republican/i);
});

it("tells the AI to choose, and never to hide behind the site", () => {
  const told = chatInstructions("", undefined, undefined, COVERAGE);
  expect(told).toContain("pick one in your first sentence");
  expect(told).not.toContain("The notes never mention");
  expect(told).not.toMatch(/"The site doesn't say" is a good/);
});

it("lets the small model say what it thinks, but not speak as Isaac", () => {
  const notes = "Isaac led a six-session lab for 20 educators in Taiwan.";
  expect(holdsUp("I'd say the lab, because he led it for 20 educators.", notes)).toBe(true);
  for (const wrong of ["I led the lab.", "I'd say I led it.", "My lab had 20 educators.", "I'd say the lab, with 40 educators."]) expect(holdsUp(wrong, notes), wrong).toBe(false);
});

it("uses the site's curly quotes, except in something to copy", () => {
  expect(curly(`He didn't say "yes" in the '90s. It's Isaac's.`)).toBe("He didn’t say “yes” in the ’90s. It’s Isaac’s.");
  expect(curly("He's 6'2\" tall")).toBe("He’s 6'2\" tall");
  const command = "claude mcp add --transport http isaac 'https://x.example'";
  expect(curly(command)).toBe(command);
});

it("never hides behind the site", () => {
  for (const [raw, better] of [
    ["The site doesn’t say.", "I don’t know."],
    ["The site doesn't say what was hardest.", "I don’t know what was hardest."],
    ["The site doesn't say he speaks Mandarin.", "I don’t know if he speaks Mandarin."],
    ["Honestly, that’s not something the site says.", "Honestly, that’s not something I know."],
    ["What the notes show is a pattern.", "What the pages show is a pattern."],
    ["The site has every photo.", "The site has every photo."],
  ]) expect(ownWords(raw)).toBe(better);
  expect(said("does he speak mandarin")).toBe("No idea, but he did spend a Fulbright year in Taiwan.");
});
