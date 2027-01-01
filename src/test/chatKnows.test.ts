// @vitest-environment node
import { describe, expect, it } from "vitest";
import { buildBriefAnswer, chatInstructions } from "../../server/brief";
import { linkPreviews, pageAsked } from "../../server/link-previews";
import { getKnowledgeChunks } from "../../server/knowledge";
import { SITE_NOTES } from "../../server/site-notes";
import { ranked } from "@/lib/aiIndexFindings";
import { musicAlbums } from "@/lib/musicAlbums";
import { albums } from "@/lib/photoAlbums";
import { education, honors, otherRoles, roles } from "@/lib/resume";
import { hiddenProjectIds, newsItems, projectItems } from "@/lib/siteContent";

const shown = projectItems.filter(({ id }) => !hiddenProjectIds.has(id));
const url = (question: string, earlier: string[] = [], onScreen?: string) => {
  const found = pageAsked(question, earlier, onScreen);
  return found && found !== "which" ? found.card.url : found;
};
const AI_LAB = "/projects/openai-product-testing-and-feedback";
const TAIWAN = "/projects/fulbright-focus-group-sponsored-by-openai";

describe("asking for a page", () => {
  it.each([
    ["can you show me to the work page?", "/work"],
    ["whats the linkl tot he work page", "/work"],
    ["take me to the work page", "/work"],
    ["link to his projects", "/work"],
    ["where can i see Isaac's work", "/work"],
    ["wrok page lnk", "/work"],
    ["work", "/work"],
    ["show me the photos", "/photos"],
    ["can i see the phtos page", "/photos"],
    ["show me photos of Portugal", `/photos?album=${albums.find(({ location }) => location.includes("Portugal"))?.folder}`],
    ["got a link to the about page?", "/about"],
    ["can I see the resume", "/about"],
    ["send me isaac's résumé", "/about"],
    ["do you have a cv", "/about"],
    ["link to the music", "/#music"],
    ["go to the homepage", "/"],
    ["show me the plain text page", "/site.md"],
    ["link to the terminal page", "/agents"],
    ["whats the link to this site", "/"],
    ["show me the openai project", AI_LAB],
    ["link to the chatgpt lab", AI_LAB],
    ["take me to the thesis page", "/projects/senior-thesis-local-journalism"],
    ["how do i get to the taiwan project", TAIWAN],
    ["linkdin link", "https://www.linkedin.com/in/isaacseiler/"],
    ["whats the github url", "https://github.com/isaaciseiler-beep"],
  ])("%s", (question, page) => {
    expect(url(question)).toBe(page);
    const [card] = linkPreviews(question, "", []);
    expect(card).toMatchObject({ url: page, asked: true });
    expect(buildBriefAnswer(question, "general").answer).not.toMatch(/beyond me|No idea|don’t know|lost me/);
  });

  it("knows what a bare link means", () => {
    expect(url("link?", ["Isaac taught educators in Taiwan.", "What about Fulbright?"])).toBe(TAIWAN);
    expect(url("can you show me it", ["Isaac takes photos too."])).toBe("/photos");
    expect(url("link to this page", [], "openai-product-testing-and-feedback")).toBe(AI_LAB);
    expect(url("can you give me a link")).toBe("which");
  });

  it.each(["What does Isaac do?", "Who is Isaac?", "How did Isaac get to OpenAI?", "Tell me about the thesis", "Is Isaac dating anyone?", "show me your weaknesses", "Does Isaac like music?", "What did Isaac do in Congress?", "how does this work", "give me a poem about soup", "one more", "what is it", "sure", "hello"])("leaves this without one: %s", question => {
    expect(pageAsked(question, ["Isaac takes photos."])).toBeUndefined();
  });
});

describe("what the chat always knows", () => {
  const notes = chatInstructions("");
  it("has everything on the site", () => {
    const missing = [
      ...shown.flatMap(({ title, summary }) => [title, summary]),
      ...[...roles, ...otherRoles, ...education, ...honors].flatMap(({ name, detail = "", years = "" }) => [name, detail, years]),
      ...albums.map(({ location }) => location),
      ...musicAlbums.flatMap(({ album, artist }) => [album, artist]),
      ...newsItems.map(({ title }) => title),
    ].filter(fact => !notes.includes(fact));
    expect(missing).toEqual([]);
  });
  it("has every state's score, inside what fits in one reply's notes", () => {
    const { content } = getKnowledgeChunks().find(({ id }) => id === "artificial-intelligence-in-state-government-index")!;
    ranked.forEach(({ state }) => expect(content).toContain(state));
    getKnowledgeChunks().forEach((chunk) => expect(chunk.content.length, chunk.id).toBeLessThan(9000));
  });
  it("leaves out what the site hides", () => {
    projectItems.filter(({ id }) => hiddenProjectIds.has(id)).forEach(({ title }) => expect(SITE_NOTES).not.toContain(title));
    expect(SITE_NOTES).not.toMatch(/youngest|Hillary/i);
  });
});

it.each(["What are Isaac's interests?", "Is Isaac into local AI models?", "what do they think about model alignment"])("knows what interests Isaac: %s", question => {
  expect(buildBriefAnswer(question, "general").answer).toContain("interface design, local AI models and model alignment");
});
