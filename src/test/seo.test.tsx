import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { Link, MemoryRouter } from "react-router-dom";
import SiteMetadata from "@/components/SiteMetadata";
import { metadataForPath } from "@/lib/seo";
import { SITE_URL } from "@/lib/site";
import { publicProfile } from "@/lib/canvas";
import handler, { llmsText, markdown, publicContent } from "../../api/public-content";
import type { ApiRequest, ApiResponse } from "../../server/http";
import { getKnowledgeChunks } from "../../server/knowledge";
import vercelConfig from "../../vercel.json";

afterEach(cleanup);

describe("search and answer engine identity", () => {
  it("uses the same grounded positioning in metadata, public retrieval, and assistant evidence", () => {
    expect(SITE_URL).toBe("https://seiler.page");
    expect(metadataForPath("/").title).toBe("Isaac Seiler | Generalist");
    expect(publicProfile.summary).toContain("generalist");
    expect(getKnowledgeChunks().find(chunk => chunk.id === "bio")?.content).toBe(publicProfile.summary);
    expect(publicContent("profile").data).toMatchObject({ headline: "Generalist", canonicalUrl: "https://seiler.page/about" });
    expect(markdown("/about")).toContain("generalist");
    expect(llmsText()).toContain("August 2025 snapshot");
  });

  it("identifies the profile's main entity and keeps publication dates honest", () => {
    const profile = metadataForPath("/about").structuredData["@graph"].find(node => node["@type"] === "ProfilePage");
    expect(profile).toMatchObject({ mainEntity: { "@id": "https://seiler.page/#person" } });
    const project = metadataForPath("/projects/artificial-intelligence-in-state-government-index");
    expect(project.description).toContain("August 2025");
    expect(JSON.stringify(project.structuredData)).not.toContain("2025-01-01");
    expect(metadataForPath("/does-not-exist").robots).toContain("noindex");
  });

  it("keeps single albums out of search results, so Photos is the one result", () => {
    for (const source of ["/", "/photos"]) {
      expect(vercelConfig.headers).toContainEqual({ source, has: [{ type: "query", key: "album" }], headers: [{ key: "X-Robots-Tag", value: "noindex, follow" }] });
    }
  });

  it("serves the public profile through the production rewrite target", () => {
    let output = "";
    const response = { statusCode: 0, setHeader() {}, end(value = "") { output += value; } };
    handler({ method: "GET", url: "/api/public-content?path=profile" } as ApiRequest, response as unknown as ApiResponse);
    expect(response.statusCode).toBe(200);
    expect(JSON.parse(output)).toMatchObject({ name: "Isaac Seiler", headline: "Generalist" });
  });

  it("serves the Photos route directly and points legacy map links to it", () => {
    expect(vercelConfig.redirects.some(route => route.source === "/photos")).toBe(false);
    expect(vercelConfig.rewrites).toContainEqual({ source: "/photos", destination: "/photos/index.html" });
    for (const source of ["/photos/map", "/photos/map.md"]) {
      expect(vercelConfig.redirects).toContainEqual({ source, destination: "/photos", permanent: true });
    }
  });

  it("leaves a built page's own description in place", () => {
    document.head.innerHTML = '<link rel="canonical" href="https://seiler.page/about"><script type="application/ld+json" data-site-structured-data>{"built":true}</script>';
    render(<MemoryRouter initialEntries={["/about"]}><SiteMetadata /><Link to="/work">Work</Link></MemoryRouter>);
    expect(document.head.querySelector('script[type="application/ld+json"]')?.textContent).toBe('{"built":true}');
    fireEvent.click(screen.getByRole("link", { name: "Work" }));
    expect(document.head.querySelectorAll('script[type="application/ld+json"]')).toHaveLength(1);
    expect(document.head.querySelector('script[type="application/ld+json"]')?.textContent).toContain("seiler.page/work");
    document.head.innerHTML = "";
  });

  it("updates the head on internal navigation without overwriting feed discovery", () => {
    const feed = document.createElement("link");
    feed.rel = "alternate";
    feed.type = "application/rss+xml";
    feed.href = "/feed.xml";
    document.head.append(feed);
    render(<MemoryRouter><SiteMetadata /><Link to="/about">About</Link><Link to="/work">Work</Link></MemoryRouter>);
    fireEvent.click(screen.getByRole("link", { name: "About" }));
    expect(document.title).toBe("About Isaac Seiler | Generalist");
    expect(document.head.querySelector('link[rel="canonical"]')?.getAttribute("href")).toBe("https://seiler.page/about");
    expect(document.head.querySelector('link[type="text/markdown"]')?.getAttribute("href")).toBe("https://seiler.page/about.md");
    fireEvent.click(screen.getByRole("link", { name: "Work" }));
    expect(document.title).toBe("AI, Policy and Research Projects | Isaac Seiler");
    expect(document.head.querySelector('meta[property="og:url"]')?.getAttribute("content")).toBe("https://seiler.page/work");
    expect(document.head.querySelectorAll('script[type="application/ld+json"]')).toHaveLength(1);
    expect(document.head.querySelector('link[type="application/rss+xml"]')).toBe(feed);
    feed.remove();
  });
});
