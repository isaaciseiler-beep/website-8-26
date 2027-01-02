import assert from "node:assert/strict";
import { ABOUT_PHOTO, PORTRAIT } from "../src/lib/siteIdentity.mjs";
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { INDEX_CSV, SITE_URL, topLevelPages, projectPriorityOrder } from "./seo-data.mjs";

const read = (file) => fs.readFileSync(path.join("dist", file), "utf8");
const jpegSize = (file) => {
  const bytes = fs.readFileSync(path.join("dist", file));
  for (let at = 2; at < bytes.length; at += 2 + bytes.readUInt16BE(at + 2)) if (bytes[at + 1] >= 0xc0 && bytes[at + 1] <= 0xc3) return [bytes.readUInt16BE(at + 7), bytes.readUInt16BE(at + 5)];
};
const routes = [...topLevelPages.map(page => page.path), ...projectPriorityOrder.map(id => `/projects/${id}`), "/agents"];
for (const route of routes) {
  const html = read(route === "/" ? "index.html" : `${route.slice(1)}/index.html`);
  const canonical = new URL(route, SITE_URL).href;
  assert.ok(html.includes(`rel="canonical" href="${canonical}"`), `Canonical: ${route}`);
  assert.ok(!html.includes("isaacseiler.xyz"), `Retired domain in ${route}`);
  const scripts = [...html.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)];
  assert.equal(scripts.length, 1, `One structured graph: ${route}`);
  const graph = JSON.parse(scripts[0][1])["@graph"];
  assert.ok(graph.find(node => node["@type"] === "Person")?.description.includes("generalist"));
  if (route === "/about") assert.equal(graph.find(node => node["@type"] === "ProfilePage")?.mainEntity["@id"], `${SITE_URL}/#person`);
  assert.equal((html.match(/<div data-static-page>/g) ?? []).length, 1, `One plain page: ${route}`);
  assert.equal((html.match(/<h1/g) ?? []).length, 1, `One main heading: ${route}`);
  assert.ok(html.includes('classList.add("scripted")'), `Plain page stays hidden while the app loads: ${route}`);
  assert.ok(html.includes('type="application/rss+xml"'), `Feed discovery: ${route}`);
  const title = html.match(/<title>([^<]*)/)[1].replaceAll("&amp;", "&"), description = html.match(/<meta name="description" content="([^"]*)/)[1];
  assert.ok(title.length <= 70, `Search results cut this title: ${route}, ${title.length}`);
  assert.ok(description.length <= 160, `Search results cut this description: ${route}, ${description.length}`);
  const shared = new URL(html.match(/property="og:image" content="([^"]*)/)[1]);
  assert.equal(shared.origin, SITE_URL, `The link preview is on this site: ${route}`);
  assert.deepEqual(jpegSize(shared.pathname), [1200, 630], `The link preview is the size apps expect: ${route}`);
  const markdown = read(`${route === "/" ? "index" : route.slice(1)}.md`);
  assert.ok(markdown.includes("Canonical:") || route === "/agents", `Markdown: ${route}`);
}
const about = read("about/index.html");
for (const { src } of [PORTRAIT, ABOUT_PHOTO]) assert.ok(Math.min(...jpegSize(src)) >= 1200, `Large enough for image search: ${src}`);
for (const { src, alt } of [ABOUT_PHOTO]) {
  assert.ok(about.includes(`<img src="${src}" alt="${alt}"`), `About shows it without JavaScript: ${src}`);
  for (const map of ["sitemap.xml", "image-sitemap.xml"]) assert.ok(read(map).includes(`<image:loc>${SITE_URL}${src}<`), `${map} lists ${src}`);
}
const everyPhoto = [PORTRAIT.src, PORTRAIT.square, ABOUT_PHOTO.src];
for (const file of ["about/index.html", "portrait/index.html", "index.html", "about.md", "llms.txt", "sitemap.xml", "image-sitemap.xml"]) assert.ok(!/isaac-seiler-(?:mirror|cafe|helicopter)/.test(read(file)), `No page shows these photos, so none is listed: ${file}`);
for (const [route, photos] of [["index.html", everyPhoto], ["portrait/index.html", everyPhoto], ["about/index.html", [ABOUT_PHOTO.src]]]) {
  const portraits = photos.map(src => SITE_URL + src);
  const graph = JSON.parse(read(route).match(/data-site-structured-data>([\s\S]*?)<\/script>/)[1])["@graph"];
  assert.deepEqual(graph.find(node => node["@type"] === "Person").image, portraits, `The person's photos: ${route}`);
  assert.equal(graph.find(node => /Page$/.test(node["@type"])).primaryImageOfPage.url, portraits[0], `The lead photo: ${route}`);
}
assert.ok(!about.includes("graduation") && !read("about.md").includes("graduation"), "The owner keeps the portrait off About");
assert.ok(read("index.html").includes('property="og:title" content="Isaac Seiler"') && read("index.html").includes('property="og:description" content="Generalist in AI, operations, and design"'), "The homepage's link preview keeps the owner's words");
assert.ok(read("site-card/index.html").includes('<a href="/portrait">') && !about.includes('"/portrait"'), "The portrait is linked from the site card and not from About");
const index = "projects/artificial-intelligence-in-state-government-index";
for (const file of [`${index}/index.html`, `${index}.md`]) {
  assert.ok(["Maryland", "Alabama", "75.6", "How it was scored"].every(text => read(file).includes(text)), `Rankings are readable without JavaScript: ${file}`);
}
assert.ok(read("projects/senior-thesis-local-journalism/index.html").includes("social glue"), "Quotes are readable without JavaScript");
for (const id of projectPriorityOrder) {
  const graph = JSON.parse(read(`projects/${id}/index.html`).match(/data-site-structured-data>([\s\S]*?)<\/script>/)[1])["@graph"];
  const work = graph.find(node => node["@id"]?.endsWith("#creativework"));
  assert.match(work.dateCreated, /^\d{4}$/, `A real year: ${id}`);
  assert.ok(work.description.includes("Isaac Seiler"), `The description names Isaac: ${id}`);
}
assert.equal(read(INDEX_CSV).trim().split("\n").length, 57, "The index's file has a header and every government");
const wholeSite = read("site.md");
for (const id of projectPriorityOrder) assert.ok(wholeSite.includes(`Canonical: ${SITE_URL}/projects/${id}\n`), `Whole site includes ${id}`);
assert.equal((wholeSite.match(/^# /gm) ?? []).length, 1, "One title in the whole site");
assert.ok(!wholeSite.includes("The whole site in one file:"), "The whole site does not point to itself");
const skill = read("skills/ask-isaac/SKILL.md");
assert.match(skill, /^---\nname: ask-isaac\ndescription: .+\n/, "Skill header");
assert.equal(JSON.parse(read(".well-known/agent-skills/index.json")).skills[0].digest, `sha256:${createHash("sha256").update(skill).digest("hex")}`, "Skill digest");
assert.ok(JSON.parse(read("openapi.json")).paths["/ask"], "API description");
for (const route of routes) {
  const html = read(route === "/" ? "index.html" : `${route.slice(1)}/index.html`);
  for (const pointer of ['title="The whole site in one file" href="/site.md"', '<a href="/site.md"', '<a href="/agents"']) assert.ok(html.includes(pointer), `${pointer} on ${route}`);
}
for (const file of ["sitemap.xml", "image-sitemap.xml", "feed.xml", "robots.txt", "llms.txt"]) {
  assert.ok(!read(file).includes("isaacseiler.xyz"), `Retired domain in ${file}`);
}
assert.ok(!read("sitemap.xml").includes("<lastmod>"), "Do not mark every rebuild as a content update");
assert.ok(!read("feed.xml").includes("<pubDate>"), "Only source years are known");
assert.ok(read("robots.txt").includes("Allow: /api/public/"));
assert.ok(read("llms.txt").includes("August 2025 snapshot"));
const config = JSON.parse(fs.readFileSync("vercel.json", "utf8"));
for (const route of routes.filter(route => route !== "/")) {
  assert.ok(config.rewrites.some(rule => rule.source === route && rule.destination === `${route}/index.html`), `Production HTML mapping: ${route}`);
}
assert.ok(config.rewrites.some(rule => rule.source === "/api/public/:path*" && rule.destination.includes("path=:path*")));
assert.ok(config.redirects.some(rule => rule.has?.some(condition => condition.value === "www.isaacseiler.xyz") && rule.destination === `${SITE_URL}/:path*`));
console.log(`Verified canonical metadata, structured data, readable content, and feed discovery on ${routes.length} built routes.`);
