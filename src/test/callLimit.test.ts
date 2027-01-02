import { expect, it } from "vitest";
import { providerCallLimit } from "../../server/call-limit";

it.each([undefined, "", "garbled", "Infinity", "-2", "2.5"])("keeps the default when the setting is broken: %s", (value) => {
  expect(providerCallLimit(value, 250)).toBe(250);
});

it("takes zero, and a number with spaces around it", () => {
  expect(providerCallLimit("0", 250)).toBe(0);
  expect(providerCallLimit(" 40 ", 250)).toBe(40);
});
