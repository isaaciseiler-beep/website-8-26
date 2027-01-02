import { expect, it } from "vitest";
import { fontFiles } from "../../scripts/fetch-fonts.mjs";

it("finds the woff2 file for each upright weight", () => {
  const face = (weight: number, file: string, style = "normal") => `@font-face { font-family: 'Satoshi'; src: url('//cdn.fontshare.com/wf/${file}.woff2') format('woff2'), url('//cdn.fontshare.com/wf/${file}.woff') format('woff'); font-weight: ${weight}; font-display: swap; font-style: ${style}; }`;
  expect(fontFiles([face(400, "A"), face(400, "B", "italic"), face(700, "C")].join("\n"))).toEqual({ 400: "https://cdn.fontshare.com/wf/A.woff2", 700: "https://cdn.fontshare.com/wf/C.woff2" });
});
