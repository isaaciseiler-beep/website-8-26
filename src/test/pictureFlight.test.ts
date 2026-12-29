import { expect, it } from "vitest";
import { placePicture } from "@/lib/pictureFlight";

it("draws a picture exactly where a covering image sits in its frame", () => {
  const { scale, x, y, hidden } = placePicture({ frame: { left: 100, top: 50, width: 300, height: 200 }, radius: 0, focus: [0.25, 0.5] }, [1600, 800]);
  expect(scale).toBe(0.25);
  expect(hidden).toEqual([0, 300, 0, 100]);
  expect([x, y]).toEqual([75, 50]);
});
