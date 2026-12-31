// The last step of the build. Tells the browser what each page may load and run, so a script that gets in some other way does nothing.
// The page's own small scripts are allowed by fingerprint, so they are read from the finished pages.
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";

const dist = path.resolve("dist");
const RULES = {
  "default-src": ["'self'"],
  // The on-device AI is WebAssembly. Nothing may run text as code.
  "script-src": ["'self'", "'wasm-unsafe-eval'"],
  "style-src": ["'self'", "'unsafe-inline'", "https://api.fontshare.com", "https://fonts.googleapis.com"],
  "font-src": ["'self'", "data:", "https://cdn.fontshare.com", "https://fonts.gstatic.com"],
  // Pictures in posts can come from anywhere Substack keeps them.
  "img-src": ["'self'", "data:", "blob:", "https:"],
  "media-src": ["'self'", "data:", "blob:", "https:"],
  "connect-src": ["'self'", "data:", "blob:", "https://*.tidal.com", "https://*.mapbox.com", "https://*.supabase.co", "wss://*.supabase.co"],
  "worker-src": ["'self'", "blob:"],
  "frame-src": ["https://www.youtube-nocookie.com", "https://platform.twitter.com"],
  "object-src": ["'none'"],
  "base-uri": ["'self'"],
  "form-action": ["'self'"],
};
const fingerprint = text => `'sha256-${createHash("sha256").update(text).digest("base64")}'`;

let pages = 0;
for (const name of fs.readdirSync(dist, { recursive: true })) {
  if (!name.endsWith(".html")) continue;
  const file = path.join(dist, name);
  const html = fs.readFileSync(file, "utf8");
  const own = [...html.matchAll(/<script(?![^>]*\b(?:src=|type="application\/))[^>]*>([\s\S]*?)<\/script>/g)].map(([, text]) => fingerprint(text));
  const policy = Object.entries(RULES).map(([rule, from]) => [rule, ...from, ...(rule === "script-src" ? own : [])].join(" ")).join("; ");
  const ruled = html.replace(/<head>/, `<head>\n    <meta http-equiv="Content-Security-Policy" content="${policy}" />`);
  if (ruled === html) throw new Error(`${name} has no head to put the policy in`);
  fs.writeFileSync(file, ruled);
  pages += 1;
}
if (!pages) throw new Error("There were no pages to protect.");
if (!fs.readdirSync(path.join(dist, "assets")).some(name => /^localChat\.worker-.*\.js$/.test(name))) throw new Error("The chat's worker has a new name, so its policy in vercel.json no longer reaches it.");
console.log(`Content policy added to ${pages} pages.`);
