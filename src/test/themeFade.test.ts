import { expect, it } from "vitest";
import { between } from "@/lib/themeFade";

it("eases colors without a tint on the way to gray, and other values by their numbers", () => {
  expect(between("88 24% 8%", "0 0% 100%", 0.5)).toBe("88 12.00% 54.00%");
  expect(between("0 0% 0%", "0 0% 100%", 0.25)).toBe("0 0.00% 25.00%");
  expect(between(".56", ".8", 0.5)).toBe("0.68");
  expect(between("58%", "74%", 1)).toBe("74%");
  expect(between("none", "0 0% 100%", 0.5)).toBe("0 0% 100%");
});
