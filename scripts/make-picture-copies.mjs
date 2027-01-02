// Makes the light copies of the site's own pictures that src/lib/photoSize.ts asks for. Run it after adding a .jpg:
//   npm install --no-save sharp && node scripts/make-picture-copies.mjs
import { existsSync, readdirSync } from "node:fs";
import sharp from "sharp";

for (const folder of ["public/project-images", "public/ai-state-index"]) {
  for (const file of readdirSync(folder).filter((name) => name.endsWith(".jpg"))) {
    for (const width of [960, 1600]) {
      const copy = `${folder}/${file.replace(/\.jpg$/, `-${width}.avif`)}`;
      if (existsSync(copy)) continue;
      await sharp(`${folder}/${file}`).rotate().resize({ width, withoutEnlargement: true }).avif({ quality: 70, effort: 4 }).toFile(copy);
    }
  }
}

// Record covers are never drawn wider than this, even on a sharp screen.
for (const file of readdirSync("public/music-artwork").filter((name) => name.endsWith(".jpg"))) {
  const copy = `public/music-artwork/${file.replace(/\.jpg$/, ".avif")}`;
  if (!existsSync(copy)) await sharp(`public/music-artwork/${file}`).rotate().resize({ width: 640, withoutEnlargement: true }).avif({ quality: 65, effort: 4 }).toFile(copy);
}
