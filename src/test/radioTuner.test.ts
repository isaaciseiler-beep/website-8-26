import { describe, expect, it } from "vitest";
import { dialPercent, easeToward, nearestStation, signalLoss, stationAtPercent, stationFrequency } from "@/lib/radioTuner";

describe("radio tuning", () => {
  it("is clear on a station and lost between two", () => {
    expect(signalLoss(4)).toBe(0);
    expect(signalLoss(4.02)).toBe(0);
    expect(signalLoss(4.5)).toBe(1);
    expect(signalLoss(4.15)).toBeCloseTo(signalLoss(3.85));
    expect(signalLoss(4.25)).toBeGreaterThan(signalLoss(4.1));
  });
  it("falls into the nearest station, leaning the way the dial was turned", () => {
    expect(nearestStation(2.35, 1, 20)).toBe(3);
    expect(nearestStation(2.35, 0, 20)).toBe(2);
    expect(nearestStation(2.65, -1, 20)).toBe(2);
    expect(nearestStation(-0.2, -1, 20)).toBe(0);
    expect(nearestStation(19.2, 1, 20)).toBe(19);
  });
  it("arrives exactly, at any frame rate", () => {
    for (const step of [1 / 144, 1 / 30]) {
      let position = 0;
      for (let time = 0; time < 3; time += step) position = easeToward(position, 1, step, 6);
      expect(position).toBe(1);
    }
  });
  it("prints every station on the FM scale and finds it again from a click", () => {
    expect(stationFrequency(0)).toBeCloseTo(88.1);
    expect(stationFrequency(19)).toBeCloseTo(107.1);
    for (let station = 0; station < 20; station++) expect(stationAtPercent(dialPercent(station), 20)).toBe(station);
    expect(stationAtPercent(-5, 20)).toBe(0);
    expect(stationAtPercent(105, 20)).toBe(19);
  });
});
