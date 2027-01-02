import { expect, it } from "vitest";
import { aboutHim } from "@/lib/thirdPerson";

it("turns Isaac's own words into words about him, with either apostrophe, and leaves quotes alone", () => {
  expect(aboutHim("I’m in Seattle. I've read it, and I built my own.")).toBe("Isaac is in Seattle. Isaac has read it, and Isaac built Isaac's own.");
  expect(aboutHim("She said “I like my job” to me.")).toBe("She said “I like my job” to Isaac.");
});
