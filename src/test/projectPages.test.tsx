import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, describe, expect, it } from "vitest";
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
afterEach(cleanup);

describe("published project pages", () => {
  it.each(published.map(project => project.id))("lists every section of %s beside its text", id => {
    open(id);
    const sections = [...document.querySelectorAll("main section")];
    expect(sections.length).toBeGreaterThan(2);
    const links = within(document.querySelector<HTMLElement>(".project-contents")!).getAllByRole("link");
    expect(links.map(link => link.getAttribute("href"))).toEqual(sections.map(section => `#${section.id}`));
    expect(links.filter(link => link.hasAttribute("aria-current"))).toHaveLength(1);
    expect(screen.getByLabelText("Ask anything about Isaac")).toBeInTheDocument();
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
  it("gives the explorer valid passages from the current text", () => {
    for (const project of published) for (const section of project.sections) {
      const question = `${section.heading} in ${project.title}`;
      expect(validateComposition(composeLocal(question, resolveCanvasPlan(question, initialPlan(), 1)))).not.toBeNull();
    }
  });
});
