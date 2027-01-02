// @vitest-environment node
import { afterEach, expect, it, vi } from "vitest";
import chatHandler from "../../api/chat";
import type { ApiRequest, ApiResponse } from "../../server/http";
import { asksForView, buildBriefAnswer, chatInstructions, dropUnasked, isUnknown, ownWords, settledAnswer } from "../../server/brief";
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

afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });
it.each([
  ["who is he voting for", /^That one’s Isaac’s to answer\. I just work here\.$/],
  ["is Isaac a democrat?", /^That one’s Isaac’s to answer/],
  ["is he more of a policy person or a tech person", /overlap is the point/],
  ["what would he be good at on a small startup team", /nobody owns it yet/],
])("answers %s itself, without calling an AI", async (question, expected) => {
  for (const key of ["MISTRAL_API_KEY", "TINKER_API_KEY", "TYPESAFE_API_KEY"]) vi.stubEnv(key, "test-only");
  vi.spyOn(console, "info").mockImplementation(() => undefined);
  const fetcher = vi.fn(); vi.stubGlobal("fetch", fetcher);
  let sent = "";
  await chatHandler({ method: "POST", body: { brief: true, messages: [{ role: "user", content: question }] } } as ApiRequest, { statusCode: 0, setHeader: () => undefined, end: (text: string) => { sent = text; } } as unknown as ApiResponse);
  expect(JSON.parse(sent).message).toMatch(expected);
  expect(fetcher).not.toHaveBeenCalled();
  expect(said(question)).toMatch(expected);
});
it("leaves fair questions about politics and teams alone", () => {
  for (const question of ["did he work for democrats", "how did he get into politics", "what campaigns did he work on", "who should I vote for", "did he lead a team", "what did he do in congress"]) expect(settledAnswer(question), question).toBeUndefined();
});
it("drops what nobody asked about what he isn't", () => {
  expect(dropUnasked("He’d keep the team moving. I wouldn’t put him in the seat that builds the core product, but he’d help.")).toBe("He’d keep the team moving.");
  expect(dropUnasked("He isn’t a coder by trade. He writes.")).toBe("He isn’t a coder by trade. He writes.");
});

it("doesn't charge a visitor for a settled answer, but stops a flood", async () => {
  vi.stubEnv("MISTRAL_API_KEY", "test-only"); vi.stubEnv("TINKER_API_KEY", ""); vi.stubEnv("TYPESAFE_API_KEY", "");
  for (const quiet of ["info", "warn"] as const) vi.spyOn(console, quiet).mockImplementation(() => undefined);
  const fetcher = vi.fn(async () => new Response("{}", { status: 500 })); vi.stubGlobal("fetch", fetcher);
  const from = async (content: string) => {
    const response = { statusCode: 0, setHeader: () => undefined, end: () => undefined };
    await chatHandler({ method: "POST", headers: { "x-forwarded-for": "203.0.113.9" }, body: { brief: true, messages: [{ role: "user", content }] } } as unknown as ApiRequest, response as unknown as ApiResponse);
    return response.statusCode;
  };
  // More than the 12 a minute that an AI question gets.
  for (let at = 0; at < 20; at++) expect(await from("who is he voting for")).toBe(200);
  expect(await from("who is he voting for")).toBe(429);
  expect(fetcher).not.toHaveBeenCalled();
  await from("what is Isaac like to work with");
  expect(fetcher).toHaveBeenCalled();
});
