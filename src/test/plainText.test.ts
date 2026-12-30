import fs from "node:fs";
import { describe, expect, it } from "vitest";
import { outline } from "@/pages/plain-text/entries";
import { parse } from "@/pages/plain-text/parse";

const file = fs.readFileSync("public/site.md", "utf8");
const blocks = parse(file);
const pages = outline(blocks);
const entries = pages.flatMap(page => [page, ...page.parts]);

describe("Plain Text", () => {
  it("keeps every character of the file, in order", () => {
    expect(blocks.map(block => block.source + "\n".repeat(block.blanks + 1)).join("")).toBe(file);
    for (const block of blocks) expect(block.tokens.map(token => token.text).join("")).toBe(block.source);
  });
  it("lists every page and part once, each with its own address", () => {
    expect(pages).toHaveLength(file.match(/^## /gm)!.length);
    expect(entries).toHaveLength(file.match(/^###? /gm)!.length);
    expect(new Set(entries.map(entry => entry.id)).size).toBe(entries.length);
  });
  it("copies exactly the Markdown a heading covers", () => {
    for (const entry of entries) {
      expect(file).toContain(entry.text);
      expect(entry.text).toMatch(/^###? /);
      expect(entry.text).not.toMatch(/---\n$/);
    }
    for (const page of pages) expect(page.text.match(/^## /gm)).toHaveLength(1);
    for (const part of pages.flatMap(page => page.parts)) expect(part.text.match(/^###? /gm)).toHaveLength(1);
  });
});
