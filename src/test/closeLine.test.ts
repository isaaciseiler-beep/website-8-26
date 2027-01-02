import { expect, it } from "vitest";
import { closeLine } from "@/lib/closeLine";

it("keeps the last words of a paragraph together without changing them", () => {
  const text = "I wanted educators to learn from one another, so others could use it.";
  expect(closeLine(text)).toBe("I wanted educators to learn from one another, so others could\u00a0use\u00a0it.");
  expect(closeLine(text).replaceAll("\u00a0", " ")).toBe(text);
});
it("leaves short text alone", () => expect(closeLine("Lucas said so.")).toBe("Lucas said so."));
