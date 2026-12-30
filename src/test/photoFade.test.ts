import { expect, it } from "vitest";
import { PHOTOS } from "@/components/photoStillParts";
import { albums } from "@/lib/photoAlbums";
import { fadeNames, openAt, pileOpacity } from "@/lib/photoFade";

it("blends any number of photos without letting the page through", () => {
  const shares = [0, .2, .5, 0, .3], opacity = pileOpacity(shares);
  // Lay them down one by one and see how much of each is left.
  const seen = opacity.map((value, index) => opacity.slice(index + 1).reduce((left, above) => left * (1 - above), value));
  seen.forEach((value, index) => expect(value).toBeCloseTo(shares[index], 9));
  expect(pileOpacity([0, 1, 0])).toEqual([0, 1, 0]);
});

it("never leaves the name line blank, even when names change midway", () => {
  let fade = { lead: openAt(0, 19), shown: openAt(0, 19) };
  for (let frame = 0; frame < 120; frame++) {
    fade = fadeNames(fade, Math.min(5, Math.floor(frame / 8)), 1 / 60);
    expect(fade.shown.reduce((sum, share) => sum + share)).toBeCloseTo(1, 6);
  }
  expect(fade.shown[5]).toBeCloseTo(1, 2);
});

it("shows one photo from every place", () => {
  expect(PHOTOS.map(({ folder }) => folder).sort()).toEqual(albums.map(({ folder }) => folder).sort());
});
