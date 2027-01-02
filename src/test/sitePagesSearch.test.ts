import { expect, it } from "vitest";
import { findOnSite } from "@/lib/searchIndex";

const first = (query: string) => findOnSite(query).groups[0]?.results[0]?.href;

it.each([["privacy", "/privacy"], ["terms", "/terms"], ["site card", "/site-card"], ["agentic", "/site-card"], ["designing", "/site-card"], ["portrait", "/portrait"], ["terminal", "/agents"], ["cookies", "/privacy"]])("finds the page for %s", (query, href) => {
  expect(first(query)).toBe(href);
});

it("still puts projects and photos first", () => {
  expect(first("taiwan")).toMatch(/^\/projects\//);
  expect(first("iceland")).toMatch(/^\/photos/);
});
