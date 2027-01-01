import { expect, it } from "vitest";
import { ranked } from "@/lib/aiIndexFindings";
import { typedAnswer } from "@/lib/suggestions";

it("gives governments with the same score the same place", () => {
  expect(ranked.slice(0, 50).map(({ rank }) => rank)).toEqual(Array.from({ length: 50 }, (_, at) => at + 1));
  expect(ranked.slice(50).map(({ rank }) => rank)).toEqual(Array(6).fill(51));
});

it("says a government is tied for last", () => {
  expect(typedAnswer(`How did ${ranked.at(-1)!.state} score?`)?.text).toContain("tied for last of 56");
});
