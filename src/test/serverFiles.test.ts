import { readdirSync } from "node:fs";
import { expect, it } from "vitest";

it("stays within the 12 server files Vercel's free plan builds", () => {
  expect(readdirSync("api", { recursive: true }).filter((name) => /\.(?:[cm]?[jt]s)$/.test(String(name))).length).toBeLessThanOrEqual(12);
});
