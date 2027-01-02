// Draws the featured photos as plain text, for the show_photo tool in api/mcp.ts. Run it after changing FEATURED in src/lib/photoAlbums.ts:
//   node scripts/make-photo-text.mjs
import { readdirSync, writeFileSync } from "node:fs";
import sharp from "sharp";

/** Fits an 80-column terminal, and keeps a reply to about 2 KB. */
const WIDE = 78;
/** A letter is about twice as tall as it is wide. */
const TALL = 0.5;
/** From dark to light, for light words on a dark screen. */
const RAMP = " .:-=+*coeaXO#%@";

const drawings = [];
for (const file of readdirSync("public/photo-strip").filter((name) => name.endsWith("-l.jpg")).sort()) {
  const photo = sharp(`public/photo-strip/${file}`);
  const { width, height } = await photo.metadata();
  const rows = Math.round((WIDE * TALL * height) / width);
  const light = await photo.resize(WIDE, rows, { fit: "fill", kernel: "lanczos3" }).greyscale().sharpen({ sigma: 0.7 }).raw().toBuffer();
  const order = [...light].sort((a, b) => a - b);
  const low = order[Math.floor(order.length * 0.03)], high = order[Math.floor(order.length * 0.97)];
  const letter = (value) => RAMP[Math.round(Math.max(0, Math.min(1, (value - low) / (high - low))) * (RAMP.length - 1))];
  drawings.push(Array.from({ length: rows }, (_, row) => [...light.subarray(row * WIDE, (row + 1) * WIDE)].map(letter).join("").trimEnd()).join("\n"));
}
writeFileSync("server/photo-text.ts", `// Made by scripts/make-photo-text.mjs. One drawing for each of featuredPhotos, in the same order.\nexport const photoText: string[] = ${JSON.stringify(drawings, null, 2)};\n`);
console.log(`${drawings.length} photos drawn.`);
