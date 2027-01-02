import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import Career from "@/components/live/Career";
import Gaps from "@/components/live/Gaps";
import Guess from "@/components/live/Guess";
import views from "@/components/live";
import StateBars from "@/components/live/StateBars";
import StateMap, { placed } from "@/components/live/StateMap";
import StateTable from "@/components/live/StateTable";
import { ranked } from "@/lib/aiIndexFindings";
import { READY } from "@/lib/aboutTalk";
import { byAsk, HOME_SETS, projectSets, typedAnswer } from "@/lib/suggestions";
import { experienceEntries } from "@/lib/experience";
import { roleMonths, roles } from "@/lib/resume";
import { projectItems } from "@/lib/siteContent";

const { report: Report, story: Story, start: Start, quotes: Quotes, products: Products } = views;
const props = { old: true, onAsk: vi.fn() };

describe("answers to touch", () => {
  it("says only what the data says", () => {
    expect(ranked).toHaveLength(56);
    expect(ranked.filter(({ compositeScore }) => compositeScore > 80)).toHaveLength(5);
    expect(ranked[0].state).toBe("Maryland");
  });
  it("moves along the bars with the arrow keys, and keeps the state when they turn into budgets", () => {
    render(<StateBars {...props} />);
    const bars = screen.getByRole("slider");
    fireEvent.keyDown(bars, { key: "ArrowRight" });
    expect(bars).toHaveAttribute("aria-valuetext", "California, score 87, number 2 of 56");
    fireEvent.click(screen.getByRole("button", { name: "Budget" }));
    expect(bars).toHaveAttribute("aria-valuetext", "California, budget $297.9B, number 2 of 56");
  });
  it("sorts the table by the column that was tapped", () => {
    render(<StateTable {...props} />);
    expect(screen.getAllByRole("rowheader")).toHaveLength(6);
    fireEvent.click(screen.getByRole("button", { name: "Staff" }));
    expect(screen.getByRole("columnheader", { name: "Staff" })).toHaveAttribute("aria-sort", "descending");
    expect(screen.getAllByRole("rowheader").map(({ textContent }) => textContent)).toContain("Texas");
  });
  it("names every job", () => {
    render(<Career {...props} />);
    const jobs = screen.getByRole("slider");
    fireEvent.keyDown(jobs, { key: "End" });
    expect(jobs).toHaveAttribute("aria-valuetext", "Institute for Nonprofit News, Digital Ecosystems Research, 2021–2022");
  });
  it("draws each job from its first month to its last, as the site's own record has them", () => {
    const names = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const said = (date?: string) => date && `${names[Number(date.slice(5)) - 1]} ${date.slice(0, 4)}`;
    const periods = experienceEntries.map(({ period }) => period);
    for (const [name, { from, to }] of Object.entries(roleMonths)) {
      expect(roles.map(role => role.name)).toContain(name);
      expect(periods.some(period => period.includes(to ? `${said(from)}-${said(to)}` : `${said(from)}`)), name).toBe(true);
    }
    const { container } = render(<Career {...props} />);
    const bars = [...container.querySelectorAll<HTMLElement>(".live-career-plot i")].map(bar => bar.style.gridColumn);
    expect(bars.at(-1)).toBe("12 / 22"); // December 2021 through September 2022
    expect(bars[3]).toBe("54 / 56"); // June and July 2025
  });
  it("shows one number at a time, and a tap goes on", () => {
    vi.stubGlobal("matchMedia", () => ({ matches: true, addEventListener() {}, removeEventListener() {} }));
    render(<Report {...props} />);
    const numbers = screen.getByRole("slider");
    expect(numbers).toHaveAttribute("aria-valuetext", "$4M+ Returned to constituents");
    fireEvent.keyDown(numbers, { key: "ArrowRight" });
    expect(numbers).toHaveAttribute("aria-valuetext", "550 Constituent cases opened");
    fireEvent.keyDown(numbers, { key: "End" });
    expect(numbers).toHaveAttribute("aria-valuetext", "51 Bills cosponsored");
    vi.unstubAllGlobals();
  });
  it("counts the right guesses and starts over", () => {
    render(<Guess {...props} />);
    for (const name of ["California", "New York", "Utah", "Alabama", "Mississippi"]) {
      fireEvent.click(screen.getByRole("button", { name }));
      if (name !== "Mississippi") fireEvent.click(screen.getByRole("button", { name: "Next" }));
    }
    expect(screen.getByRole("status")).toHaveTextContent("4 of 5 right");
    fireEvent.click(screen.getByRole("button", { name: "Again" }));
    expect(screen.getByRole("status")).toHaveTextContent("1 of 5");
  });
  it("puts every government on the map once, and starts at the one that was asked about", () => {
    expect(placed).toBe(true);
    render(<StateMap {...props} pick="Ohio" />);
    expect(screen.getByRole("slider").getAttribute("aria-valuetext")).toMatch(/^Ohio, score 45,/);
  });
  it("counts who has what", () => {
    render(<Gaps {...props} />);
    fireEvent.click(screen.getByRole("button", { name: "Training" }));
    const count = ranked.filter(({ criteria }) => criteria.training > 0).length;
    expect(screen.getByRole("status")).toHaveTextContent(`${count} of 56 show employee training`);
    expect(document.querySelectorAll(".live-squares [data-on]")).toHaveLength(count);
  });
  it("lights the newsroom that was tapped, then opens its story", () => {
    render(<Story {...props} />);
    const paper = screen.getByRole("link", { name: /The New York Times/ });
    expect(paper).toHaveAttribute("href", expect.stringContaining("nytimes.com"));
    const opened = vi.fn();
    const stay = (event: Event) => { if (!event.defaultPrevented) opened(); event.preventDefault(); };
    window.addEventListener("click", stay);
    fireEvent.click(paper);
    expect(opened).not.toHaveBeenCalled();
    expect(paper).toHaveAttribute("data-on");
    expect(document.querySelector(".live-press-story [data-on]")).toHaveAttribute("href", paper.getAttribute("href"));
    fireEvent.click(paper);
    expect(opened).toHaveBeenCalledOnce();
    window.removeEventListener("click", stay);
  });
  it("has every quote and every product, and doors that ask", () => {
    render(<Quotes {...props} />);
    expect(screen.getByRole("slider")).toHaveAttribute("aria-valuemax", "4");
    render(<Products {...props} />);
    document.querySelectorAll(".live-products img").forEach(picture => expect(picture.getAttribute("src")).toBeTruthy());
    const onAsk = vi.fn();
    render(<Start {...props} onAsk={onAsk} />);
    fireEvent.click(screen.getByRole("button", { name: "Congress" }));
    expect(onAsk.mock.calls[0][0].view).toBe("report");
  });
});

describe("typed questions with an answer to touch", () => {
  it.each([
    ["Who is Isaac?", "career"], ["show me his resume", "career"], ["what's their experience?", "career"], ["what has Isaac worked on", "work"], ["projects", "work"],
    ["What are Isaac's strengths?", "best"], ["why should we hire him?", "best"], ["show me some photos", "photos"], ["tell me about the thesis", "quotes"],
    ["How did California score?", "map"], ["is west virginia ready for ai", "map"], ["where do I start?", "start"], ["What AI gaps did Isaac find in states?", "gaps"], ["openai", "products"],
  ])("%s", (question, view) => { expect(typedAnswer(question)?.view).toBe(view); expect(views).toHaveProperty(view); });
  it("starts the map at the state, and says its score", () => {
    expect(typedAnswer("how did West Virginia rank?")).toMatchObject({ pick: "West Virginia", text: expect.stringMatching(/^West Virginia scored \d+ out of 100, number \d+ of 56\.$/) });
    expect(typedAnswer("what about dc's score")?.pick).toBeUndefined();
    expect(typedAnswer("how did washington dc score")?.pick).toBe("District of Columbia");
  });
  it("knows the jobs the résumé leaves out", () => {
    for (const question of ["What other jobs has he had?", "other roles", "Any other jobs?"]) expect(typedAnswer(question)?.text).toMatch(/Student Life/);
  });
  it.each(["what is journalism?", "hello", "what is photography", "what should I cook in Ohio?", "who are you", "what does Isaac think about congress?", "is Georgia nice", "what camera does Isaac use for photos", "I want to hire Isaac"])("leaves “%s” to the chat", question => expect(typedAnswer(question)).toBeUndefined());
  it("shows nothing that doesn’t exist", () => {
    const all = [...READY, ...HOME_SETS.flatMap(({ ready }) => ready), ...projectItems.flatMap(({ id }) => projectSets(id)?.flatMap(({ ready }) => ready) ?? [])];
    all.forEach(({ view, ask }) => { if (view) expect(views).toHaveProperty(view); expect(ask).toContain("Isaac"); });
    expect(byAsk("What did Isaac’s Congress report show?").card?.url).toContain("congressional");
  });
});
