// Makes the copies of small photos that src/lib/photoSize.ts asks for, into dist/small-photos. The stored files are only read.
// A photo that can't be fetched is skipped, and the page then shows the stored file.
import { mkdir, copyFile, readFile, rename, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { createHash } from "node:crypto";
import { availableParallelism } from "node:os";
import { build } from "esbuild";
import sharp from "sharp";

const root = process.cwd();
const bundle = await build({
  stdin: { contents: `export { albums, albumPhotos } from "@/lib/photoAlbums"; export { projectItems } from "@/lib/siteContent"; export { smallCopy } from "@/lib/photoSize";`, resolveDir: root, loader: "ts" },
  alias: { "@": path.join(root, "src") }, bundle: true, write: false, format: "esm", platform: "node", logLevel: "error",
});
const { albums, albumPhotos, projectItems, smallCopy } = await import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].contents).toString("base64")}`);

const out = path.join(root, "dist/small-photos");
// Vercel keeps this folder between builds, so each photo is made once. Changing this file makes them all again.
const recipe = createHash("sha256").update(await readFile(new URL(import.meta.url))).digest("hex").slice(0, 10);
const cache = path.join(root, "node_modules/.cache/small-photos", recipe);
await Promise.all([mkdir(out, { recursive: true }), mkdir(cache, { recursive: true })]);

/** These two have three stray rows of pixels along the bottom. */
const TRIM = new Set(["7BE8EA00-0432-4CE4-BD5D-43C00FC31ADC", "C0499536-625B-47BE-B6D3-38CD853AEA17"]);

/** A light one for the homepage's row on a phone, one close to the stored size for phones, one enlarged for sharp screens. Tall photos stop at the height. */
const SIZES = [
  { width: 640, height: 960, sharpen: { sigma: 0.5, m1: 0.3, m2: 1 }, quality: 75 },
  { width: 1080, height: 1620, sharpen: { sigma: 0.6, m1: 0.3, m2: 1 }, quality: 82 },
  { width: 2048, height: 2400, sharpen: { sigma: 1.1, m1: 0.4, m2: 1.6 }, quality: 75 },
];

const exists = (file) => stat(file).then(() => true, () => false);
const photos = new Map([...albums.flatMap(albumPhotos), ...projectItems.map((item) => item.image)].map((src) => [smallCopy(src), src]).filter(([id]) => id));

async function download(src, tries = 2) {
  try {
    const answer = await fetch(src, { signal: AbortSignal.timeout(20000) });
    if (!answer.ok) throw new Error(`HTTP ${answer.status}`);
    return Buffer.from(await answer.arrayBuffer());
  } catch (error) {
    if (tries > 1) return download(src, tries - 1);
    throw error;
  }
}

let made = 0, kept = 0, offline = 0;
const missed = [];
async function make(id, src) {
  const files = SIZES.map(({ width }) => `${id}-${width}.avif`);
  if ((await Promise.all(files.map((file) => exists(path.join(cache, file))))).every(Boolean)) kept++;
  else {
    // With no network at all, a few tries are enough to know.
    if (offline >= 4 && !made) { missed.push(id); return; }
    let photo;
    try {
      photo = await sharp(await download(src)).rotate().png().toBuffer({ resolveWithObject: true });
      photo = await sharp(photo.data).extract({ left: 0, top: 0, width: photo.info.width, height: photo.info.height - (TRIM.has(id) ? 3 : 0) }).png().toBuffer();
      for (const [index, { width, height, sharpen, quality }] of SIZES.entries()) {
        const large = await sharp(photo).resize({ width, height, fit: "inside", kernel: "lanczos3" }).sharpen(sharpen).avif({ quality, effort: 1 }).toBuffer();
        // Written under another name first, so a stopped build never leaves half a picture.
        const file = path.join(cache, files[index]);
        await writeFile(`${file}.part`, large);
        await rename(`${file}.part`, file);
      }
      made++;
    } catch { offline++; missed.push(id); return; }
  }
  await Promise.all(files.map((file) => copyFile(path.join(cache, file), path.join(out, file))));
}

const queue = [...photos];
await Promise.all(Array.from({ length: Math.min(8, availableParallelism() * 2) }, async () => { while (queue.length) await make(...queue.shift()); }));
console.log(`Small photos: ${made} made, ${kept} kept from the last build${missed.length ? `, ${missed.length} not reachable (the stored files show instead)` : ""}.`);
