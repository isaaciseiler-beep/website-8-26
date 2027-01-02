import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ThemeProvider } from "@/components/ThemeProvider";
import { initialPlan } from "@/lib/canvas";
import { composeLocal, resolveCanvasPlan, validateComposition } from "@/lib/genui";
import { hiddenProjectIds, projectItems } from "@/lib/siteContent";
import AIStateGovernmentIndexPage from "@/pages/AIStateGovernmentIndexPage";
import ProjectDetailPage from "@/pages/ProjectDetailPage";

const published = projectItems.filter(project => !hiddenProjectIds.has(project.id));
const INDEX = "artificial-intelligence-in-state-government-index";
const open = (id: string) => render(
  <ThemeProvider><MemoryRouter initialEntries={[`/projects/${id}`]}><Routes>
    <Route path={`/projects/${INDEX}`} element={<AIStateGovernmentIndexPage />} />
    <Route path="/projects/:id" element={<ProjectDetailPage />} />
  </Routes></MemoryRouter></ThemeProvider>);
afterEach(() => { cleanup(); vi.useRealTimers(); vi.restoreAllMocks(); });

describe("published project pages", () => {
  it.each(published.map(project => project.id))("opens %s with its title and picture, and no list of sections or back arrow", id => {
    open(id);
    const sections = [...document.querySelectorAll("main section")];
    expect(sections.length).toBeGreaterThan(2);
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(document.querySelector(".project-opening-picture img")).not.toBeNull();
    expect(document.querySelector('a[href^="#"]')).toBeNull();
    expect(screen.queryByRole("navigation", { name: "On this page" })).toBeNull();
    expect(screen.queryByRole("button", { name: /^Back to/ })).toBeNull();
    expect(screen.getByLabelText("Ask anything about Isaac")).toBeInTheDocument();
  });
  it("offers to read on after two seconds, until the page is scrolled", () => {
    vi.useFakeTimers();
    let y = 0;
    vi.spyOn(window, "scrollY", "get").mockImplementation(() => y);
    const scroll = (to: number) => act(() => { y = to; window.dispatchEvent(new Event("scroll")); });
    const wait = (ms: number) => act(() => { vi.advanceTimersByTime(ms); });
    const offered = () => document.querySelector(".project-read-more")!.hasAttribute("data-shown");
    open(INDEX);
    wait(1900); expect(offered()).toBe(false);
    wait(200); expect(offered()).toBe(true);
    fireEvent.click(document.querySelector(".project-read-more")!);
    expect(document.activeElement).toBe(document.querySelector(".project-opening + *"));
    scroll(300); expect(offered()).toBe(false);
    scroll(0); wait(5000); expect(offered()).toBe(false);
    cleanup();
    open(INDEX); scroll(300); wait(5000); expect(offered()).toBe(false);
  });
  it("keeps the title for an open chat, out of a screen reader's way", () => {
    const { container } = open("congressional-office-setup-100-day-report");
    const above = container.querySelector(".home-pane .project-title-above")!;
    expect(above.textContent).toBe(container.querySelector("h1")!.textContent);
    expect(above).toHaveAttribute("aria-hidden", "true");
  });

  it("swaps the title for the chat box by itself, and ends in the right place after a quick change of direction", () => {
    vi.useFakeTimers();
    let y = 0;
    vi.spyOn(window, "scrollY", "get").mockImplementation(() => y);
    vi.stubGlobal("matchMedia", (media: string) => ({ media, matches: false, addEventListener() {}, removeEventListener() {} }));
    const scroll = (to: number) => act(() => { y = to; window.dispatchEvent(new Event("scroll")); });
    const wait = (ms: number) => act(() => { vi.advanceTimersByTime(ms); });
    const state = () => { const page = document.querySelector(".project")!; return [page.hasAttribute("data-at-start"), page.hasAttribute("data-swapping")]; };
    open(INDEX);
    wait(1000); scroll(40); expect(state()).toEqual([true, false]);
    scroll(80); expect(state()).toEqual([false, true]);
    wait(330); expect(state()).toEqual([false, false]);
    scroll(40); expect(state()).toEqual([false, false]);
    scroll(0); expect(state()).toEqual([true, true]);
    wait(100); scroll(200); expect(state()).toEqual([true, true]);
    wait(230); expect(state()).toEqual([false, true]);
    wait(330); expect(state()).toEqual([false, false]);
    vi.unstubAllGlobals();
  });
  it("shows outlets by their logos and still says their names", () => {
    open("congressional-office-setup-100-day-report");
    expect(screen.getByRole("link", { name: /^Reuters\s*: Bipartisan bill/ }).querySelector("svg path")).not.toBeNull();
    expect(screen.getByRole("link", { name: /^FOX 17\s*: / })).toBeInTheDocument();
    expect(document.querySelector('iframe, main a[href*="x.com"]')).toBeNull();
  });
  it.each(published.map(project => project.id))("never repeats a picture on %s", id => {
    open(id);
    const pictures = [...document.querySelectorAll("main img")].map(image => image.getAttribute("src"));
    expect(new Set(pictures).size).toBe(pictures.length);
  });
  it("tells every story in Isaac's own voice, without a superlative nobody can check", () => {
    for (const project of published) {
      const text = [project.lead, ...project.sections.flatMap(section => section.paragraphs ?? [])].join(" ");
      expect(text).not.toMatch(/\bIsaac\b|youngest|—/);
    }
  });
  it("finds a state, shows its details, and lists the rest on request", () => {
    open(INDEX);
    expect(document.querySelectorAll(".index-row")).toHaveLength(10);
    fireEvent.click(screen.getByRole("button", { name: "Show all 56" }));
    expect(document.querySelectorAll(".index-row")).toHaveLength(56);
    fireEvent.change(screen.getByLabelText("Find a state or territory"), { target: { value: "utah" } });
    expect(document.querySelectorAll(".index-row")).toHaveLength(1);
    fireEvent.click(screen.getByRole("button", { name: /Utah/ }));
    expect(screen.getByText("Workforce")).toBeInTheDocument();
  });
  it("lists everyone interviewed for the thesis, and opens a finding in full", () => {
    open("senior-thesis-local-journalism");
    fireEvent.click(screen.getByRole("button", { name: "Show all 17" }));
    fireEvent.click(screen.getByRole("button", { name: /^William/ }));
    expect(screen.getByText(/purchased a news outlet/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /^Regulation/ }));
    expect(screen.getByText(/wary of long-term/)).toBeInTheDocument();
  });
  it("gives the explorer valid passages from the current text", () => {
    for (const project of published) for (const section of project.sections) {
      const question = `${section.heading} in ${project.title}`;
      expect(validateComposition(composeLocal(question, resolveCanvasPlan(question, initialPlan(), 1)))).not.toBeNull();
    }
  });
});
