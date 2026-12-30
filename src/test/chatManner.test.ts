import { expect, it } from "vitest";
import { splitReply, tapbackFor } from "../../server/chat-manner";
import { linkPreviews } from "../../server/link-previews";
import { projectItems } from "../lib/siteContent";

it("breaks a reply between sentences, never inside one", () => {
  expect(splitReply("Hey! What’s on your mind?")).toHaveLength(1);
  expect(splitReply("Before Summation, Isaac was a Fulbright Scholar in Taiwan. Earlier came Boehringer Ingelheim and the U.S. House.")).toEqual(["Before Summation, Isaac was a Fulbright Scholar in Taiwan.", "Earlier came Boehringer Ingelheim and the U.S. House."]);
  const long = "The first sentence is about this long. The second one is much the same length. A third one follows right after it. And a fourth finishes the thought.";
  expect(splitReply(long).length).toBe(3);
  expect(splitReply(long).join(" ")).toBe(long);
});

it("reacts only when a person would", () => {
  expect(tapbackFor("congrats!")).toBe("heart");
  expect(tapbackFor("tell me a joke")).toBe("haha");
  expect(tapbackFor("thanks so much")).toBe("heart");
  for (const plain of ["What has Isaac worked on?", "I don't love this site", "how old is isaac"]) expect(tapbackFor(plain)).toBeUndefined();
});

it("shows at most two cards, all for pages that exist", () => {
  const urls = (question: string, answer = "", sources: string[] = []) => linkPreviews(question, answer, sources).map(card => card.url);
  const outside = new Set(projectItems.flatMap(project => project.sections.flatMap(section => section.links?.map(link => link.href) ?? [])));
  expect(urls("photos of Taiwan", "", ["/photos"])).toEqual(["/photos?album=Taiwan"]);
  expect(urls("did reuters cover it", "", ["/projects/congressional-office-setup-100-day-report"])).toHaveLength(2);
  for (const question of ["reuters", "study mode", "pulse", "atlas", "group chats", "100 chats", "field guide", "read the thesis"]) {
    const [first] = urls(question);
    expect(outside.has(first), question).toBe(true);
  }
  expect(urls("what's the weather", "No idea.")).toEqual([]);
  expect(urls("linkedin and github and substack")).toHaveLength(2);
  expect(urls("see https://evil.example/projects", "", ["https://evil.example", "/nowhere"])).toEqual([]);
});
