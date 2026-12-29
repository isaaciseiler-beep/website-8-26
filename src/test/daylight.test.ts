import { describe, expect, it } from "vitest";
import { seattleNight, seattleSun } from "@/lib/daylight";

/** Minutes after midnight on Seattle's clock when the sun crosses the horizon, as almanacs count it. */
const crossing = (day: string, rising: boolean) => {
  const start = Date.parse(`${day}T08:00:00Z`);
  for (let minute = 1; minute < 1440; minute++) {
    const before = seattleSun(new Date(start + (minute - 1) * 60_000)) > -0.833;
    const after = seattleSun(new Date(start + minute * 60_000)) > -0.833;
    if (after !== before && after === rising) {
      const [hour, mins] = new Date(start + minute * 60_000).toLocaleTimeString("en-GB", { timeZone: "America/Los_Angeles", hour: "2-digit", minute: "2-digit" }).split(":").map(Number);
      return hour * 60 + mins;
    }
  }
  return NaN;
};

describe("Seattle's daylight", () => {
  it.each([
    ["2026-06-21", 5 * 60 + 11, 21 * 60 + 11],
    ["2026-12-21", 7 * 60 + 55, 16 * 60 + 20],
  ])("matches the published sunrise and sunset on %s", (day, sunrise, sunset) => {
    expect(Math.abs(crossing(day, true) - sunrise)).toBeLessThanOrEqual(3);
    expect(Math.abs(crossing(day, false) - sunset)).toBeLessThanOrEqual(3);
  });
  it("is fully day at noon, fully night at midnight, and in between at sunset", () => {
    expect(seattleNight(new Date("2026-12-29T20:10:00Z"))).toBe(0);
    expect(seattleNight(new Date("2026-12-29T08:10:00Z"))).toBe(1);
    const sunset = seattleNight(new Date("2026-12-30T00:26:00Z"));
    expect(sunset).toBeGreaterThan(0.2);
    expect(sunset).toBeLessThan(0.8);
  });
});
