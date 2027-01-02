/** Draws public/project-images/site-card.jpg, the still cover of the site card, with the site's own pointers (src/lib/pointers.ts).
 * Start the site first (npm run dev), then: node scripts/make-pointer-cover.mjs http://127.0.0.1:8080
 * Afterwards run scripts/make-picture-copies.mjs for its light copies. */
import { writeFileSync } from "node:fs";
import { chromium } from "@playwright/test";

const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_EXECUTABLE_PATH });
const page = await browser.newPage({ viewport: { width: 900, height: 600 }, deviceScaleFactor: 2 });
await page.goto(`${process.argv[2]}/404-cover`);
const data = await page.evaluate(async () => {
  const { startPointers } = await import("/src/lib/pointers.ts");
  const canvas = Object.assign(document.createElement("canvas"), { style: "position:fixed;inset:0;width:900px;height:600px" });
  document.body.append(canvas);
  startPointers(canvas, false, true);
  while (!("live" in canvas.dataset)) await new Promise(requestAnimationFrame);
  await new Promise(requestAnimationFrame);
  const flat = Object.assign(document.createElement("canvas"), { width: 1800, height: 1200 }), pen = flat.getContext("2d");
  pen.fillStyle = "#141414";
  pen.fillRect(0, 0, 1800, 1200);
  pen.drawImage(canvas, 0, 0);
  return flat.toDataURL("image/jpeg", 0.9);
});
writeFileSync("public/project-images/site-card.jpg", Buffer.from(data.split(",")[1], "base64"));
await browser.close();
