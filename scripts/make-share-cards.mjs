// Makes the picture each page shows when its link is shared, and the icons drawn from public/icon.svg.
// Run it after changing a card's words or photo, then look at the results:
//   node scripts/make-share-cards.mjs   (CHROMIUM_PATH points it at another Chromium)
import { mkdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { chromium } from "@playwright/test";
import { build } from "esbuild";

const root = process.cwd();
const bundle = await build({
  stdin: { contents: `export { ranked } from "@/lib/aiIndexFindings"; export { ROWS } from "@/lib/stateSquares";`, resolveDir: root, loader: "ts" },
  alias: { "@": path.join(root, "src") }, bundle: true, write: false, format: "esm", platform: "node", logLevel: "error",
});
const { ranked, ROWS } = await import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].contents).toString("base64")}`);

const data = (file) => `data:image/jpeg;base64,${readFileSync(path.join(root, "public", file)).toString("base64")}`;
const photo = (file, place = "50% 50%") => `<i style="flex:1;background-image:url(${data(file)});background-position:${place}"></i>`;
/** The photo row from the homepage: slices, with one open. */
const row = (before, open, after) => [...before, open, ...after].map(([file, place = "50% 50%"]) => `<i style="flex:${file === open[0] ? "1" : "0 0 23px"};background-image:url(${data(file)});background-position:${place}"></i>`).join("");
/** The index's own map of squares, brighter for a higher score. */
const map = () => `<div class="map">${ranked.map(({ state, compositeScore }) => {
  const at = ROWS.findIndex((names) => names.includes(state));
  return `<b style="grid-area:${at + 1}/${ROWS[at].indexOf(state) + 1};opacity:${(.1 + .9 * compositeScore / 100).toFixed(3)}"></b>`;
}).join("")}</div>`;
const project = (name) => `project-images/${name}.jpg`;
const strip = (number) => `photo-strip/${number}-l.jpg`;

const cards = {
  "chatgpt-lab": ["ChatGPT Lab", photo(project("chatgpt-campaign"), "22% 50%")],
  taiwan: ["Fulbright Taiwan ChatGPT Lab", photo(project("chatlab"))],
  "state-ai-index": ["State Government AI Index", map()],
  congress: ["First 100 Days in Congress", photo(project("caphill"), "52% 50%")],
  "local-news": ["AI and Local News in Australia", photo(project("ainews"), "60% 50%")],
  "boehringer-cares": ["Boehringer Cares Foundation Rebrand", photo(project("bicares"), "52% 50%")],
  work: ["Projects", row([[project("chatgpt-campaign"), "10% 50%"], [project("bicares"), "33% 50%"]], [project("caphill"), "52% 50%"], [[project("chatlab"), "64% 50%"], [project("ainews"), "70% 50%"], [project("aiindex"), "35% 50%"]])],
  photos: ["Photos", row([[strip("03"), "75% 50%"], [strip("06"), "50% 50%"]], [strip("07"), "20% 50%"], [[strip("10"), "30% 50%"], [strip("12"), "60% 50%"], [strip("13"), "70% 50%"]])],
};

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
mkdirSync("public/share", { recursive: true });
for (const [name, [title, picture]] of Object.entries(cards)) {
  await page.setContent(`<style>
    body { margin: 0; width: 1200px; height: 630px; background: #000; color: #fff; font: 300 48px/1.12 Satoshi, "Inter Display", Inter, sans-serif; letter-spacing: -.015em; }
    p { position: absolute; left: 56px; width: 340px; margin: 0; text-wrap: balance; }
    .name { top: 50px; font-size: 26px; letter-spacing: 0; opacity: .62; }
    .title { bottom: 48px; }
    .frame { position: absolute; left: 420px; top: 56px; width: 724px; height: 518px; display: flex; gap: 2px; overflow: hidden; border-radius: 12px; }
    i { background-size: cover; }
    .map { margin: auto; width: 680px; display: grid; grid-template: repeat(9, 1fr) / repeat(11, 1fr); gap: 7px; }
    b { aspect-ratio: 1.12; border-radius: 7px; background: #fff; }
  </style><p class="name">Isaac Seiler</p><p class="title">${title}</p><div class="frame">${picture}</div>`);
  await page.waitForTimeout(150);
  await page.screenshot({ path: `public/share/${name}.jpg`, type: "jpeg", quality: 88 });
}

// Photos of the owner, cropped wide with no words: one for the homepage and Portrait, one for About.
for (const [name, file, place] of [["isaac-seiler", "isaac-seiler-graduation", "55% 51.5%/1700px"], ["about", "isaac-seiler-portrait", "50% 37%/cover"]]) {
  await page.setContent(`<style>body{margin:0;height:630px;background:url(${data(project(file))}) ${place}}</style>`);
  await page.waitForTimeout(150);
  await page.screenshot({ path: `public/share/${name}.jpg`, type: "jpeg", quality: 90 });
}

const icon = readFileSync("public/icon.svg", "utf8");
for (const [file, size] of [["apple-touch-icon.png", 180], ["icon-192.png", 192]]) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<style>body{margin:0}svg{display:block;width:100vw;height:100vh}</style>${icon}`);
  await page.screenshot({ path: `public/${file}` });
}
await browser.close();
