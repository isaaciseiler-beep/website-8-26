import { existsSync } from "node:fs";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import LinkCard from "@/components/LinkCard";
import { projectItems } from "@/lib/siteContent";

const files = projectItems.flatMap(project => project.sections.flatMap(section => section.links ?? [])).map(link => link.href).filter(href => href.startsWith("/"));

describe("files kept on the site", () => {
  it("are all there", () => {
    expect(files.length).toBeGreaterThan(0);
    expect(files.filter(href => !existsSync(`public${href}`))).toEqual([]);
  });

  it("open in their own tab from a chat card, while pages open in place", () => {
    render(<MemoryRouter><LinkCard card={{ url: "/files/holding-the-line.pdf", title: "Thesis", site: "seiler.page" }} /><LinkCard card={{ url: "/about", title: "About", site: "seiler.page" }} /></MemoryRouter>);
    expect(screen.getByRole("link", { name: /Thesis/ })).toHaveAttribute("target", "_blank");
    expect(screen.getByRole("link", { name: "About" })).not.toHaveAttribute("target");
  });
});
