// Gets the site's typeface, so it comes from this site and not from Fontshare on every visit.
// Satoshi's free license allows serving it from your own site but not handing out its files, so they are fetched, unchanged, for each build and never kept in the repository.
import fs from "node:fs";
import path from "node:path";

const WEIGHTS = ["300", "400", "500", "700"];
const SHEET = `https://api.fontshare.com/v2/css?f[]=satoshi@${WEIGHTS.join(",")}&display=swap`;
const folder = path.resolve("public/fonts");
const fileFor = weight => path.join(folder, `satoshi-${weight}.woff2`);

const get = async (address, tries = 4) => {
  for (let turn = 1; ; turn += 1) {
    try {
      // Without a browser's name, Fontshare may leave woff2 out.
      const response = await fetch(address, { headers: { "User-Agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36" }, signal: AbortSignal.timeout(15000) });
      if (!response.ok) throw new Error(`${response.status} from ${new URL(address).host}`);
      return response;
    } catch (error) {
      if (turn === tries) throw error;
      await new Promise(done => setTimeout(done, turn * 1500));
    }
  }
};

/** The woff2 address for each upright weight in a stylesheet. */
export const fontFiles = sheet => Object.fromEntries([...sheet.matchAll(/@font-face\s*{([^}]*)}/g)].flatMap(([, rules]) => {
  const weight = /font-weight:\s*(\d+)/.exec(rules)?.[1];
  const address = /url\(\s*['"]?([^'")]+\.woff2[^'")]*)/.exec(rules)?.[1];
  return weight && address && !/font-style:\s*italic/.test(rules) ? [[weight, new URL(address, "https://api.fontshare.com").href]] : [];
}));

async function main() {
  if (WEIGHTS.every(weight => fs.existsSync(fileFor(weight)))) return;
  const onServer = Boolean(process.env.VERCEL);
  try {
    const files = fontFiles(await (await get(SHEET, onServer ? 4 : 1)).text());
    fs.mkdirSync(folder, { recursive: true });
    await Promise.all(WEIGHTS.map(async weight => {
      if (!files[weight]) throw new Error(`no woff2 for weight ${weight}`);
      const font = Buffer.from(await (await get(files[weight])).arrayBuffer());
      if (font.subarray(0, 4).toString("latin1") !== "wOF2") throw new Error(`weight ${weight} is not a woff2 file`);
      fs.writeFileSync(fileFor(weight), font);
    }));
    console.log("Satoshi is ready to serve from this site.");
  } catch (error) {
    // Online, the last good version of the site stays up. Elsewhere, the computer's own font will do.
    if (onServer) throw new Error(`Satoshi could not be fetched: ${error.message}`);
    console.warn(`Satoshi could not be fetched (${error.message}), so the system font is used.`);
  }
}
if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(import.meta.filename)) await main();
