import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import Career from "@/components/live/Career";
import Figures from "@/components/live/Figures";
import Guess from "@/components/live/Guess";
import { LIVE } from "@/components/live/liveAnswers";
import StateBars from "@/components/live/StateBars";
import StateTable from "@/components/live/StateTable";
import { ranked } from "@/lib/aiIndexFindings";

const props = { old: true, onAsk: vi.fn() };

describe("answers to touch", () => {
  it("asks short questions that name Isaac, and says only what the data says", () => {
    LIVE.forEach(({ ask }) => { expect(ask).toContain("Isaac"); expect(ask.split(" ").length).toBeLessThanOrEqual(7); });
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
  it("shows one number at a time, and a tap goes on", () => {
    vi.stubGlobal("matchMedia", () => ({ matches: true, addEventListener() {}, removeEventListener() {} }));
    render(<Figures {...props} />);
    const numbers = screen.getByRole("slider");
    expect(numbers).toHaveAttribute("aria-valuetext", "$4M+ returned to constituents");
    fireEvent.keyDown(numbers, { key: "ArrowRight" });
    expect(numbers).toHaveAttribute("aria-valuetext", "550 constituent cases opened");
    fireEvent.keyDown(numbers, { key: "End" });
    expect(numbers).toHaveAttribute("aria-valuetext", "51 bills cosponsored");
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
});
