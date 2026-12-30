import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import AskBox, { forgetConversation } from "@/components/AskBox";
import { OPENING, READY, readyFor } from "@/lib/aboutTalk";
import { averages, cropFor, gridFor, PHOTO } from "@/lib/mosaic";
import { education, honors, roles } from "@/lib/resume";
import { PROFILE_BIO } from "@/lib/siteIdentity.mjs";

const talk = (open?: string) => <MemoryRouter><AskBox talk={{ opening: OPENING, ready: READY, open }} /></MemoryRouter>;
const settle = () => act(async () => { await vi.advanceTimersByTimeAsync(600); });

describe("About as a conversation", () => {
  const fetching = vi.fn();
  beforeEach(() => { vi.useFakeTimers(); vi.stubGlobal("fetch", fetching); });
  afterEach(() => { cleanup(); forgetConversation(); fetching.mockReset(); vi.unstubAllGlobals(); vi.useRealTimers(); });

  it("holds the whole bio and résumé word for word", () => {
    expect(OPENING.paragraphs).toEqual(PROFILE_BIO);
    expect(READY.map(({ rows }) => rows).filter(Boolean)).toEqual([roles, education, honors]);
    expect(new Set(READY.map(({ ask }) => ask)).size).toBe(READY.length);
  });

  it("opens with the bio and answers a tapped question without the AI", async () => {
    render(talk());
    PROFILE_BIO.slice(1).forEach(line => expect(screen.getByText(line)).toBeTruthy());
    const before = screen.getAllByRole("button", { name: /\?$/ }).length;
    fireEvent.click(screen.getByRole("button", { name: "Where have you worked?" }));
    await settle();
    expect(screen.getByText("Institute for Nonprofit News")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Where have you worked?" })).toBeNull();
    expect(before).toBe(3);
    expect(screen.getAllByRole("button", { name: /\?$/ })).toHaveLength(before);
    expect(fetching).not.toHaveBeenCalled();
  });

  it("still offers three once everything has been asked", async () => {
    render(talk());
    for (let turn = 0; turn < READY.length + 2; turn++) { fireEvent.click(screen.getAllByRole("button", { name: /\?$/ })[0]); await settle(); }
    expect(screen.getAllByRole("button", { name: /\?$/ })).toHaveLength(3);
    expect(fetching).not.toHaveBeenCalled();
  });

  it("gives the same answer when the question is typed", async () => {
    expect(readyFor("any honors", READY)?.id).toBe("honors");
    render(talk());
    const box = screen.getByRole("textbox");
    fireEvent.change(box, { target: { value: "any honors" } });
    fireEvent.keyDown(box, { key: "Enter" });
    await settle();
    expect(screen.getByText("Truman Scholarship")).toBeTruthy();
    expect(fetching).not.toHaveBeenCalled();
  });

  it("opens the answer a link asks for", async () => {
    render(talk("experience"));
    await settle();
    expect(screen.getByText("Boehringer Ingelheim")).toBeTruthy();
  });

  it("keeps About's opening off other pages until the visitor speaks", async () => {
    const page = render(talk());
    page.unmount();
    const home = render(<MemoryRouter><AskBox /></MemoryRouter>);
    expect(screen.queryByText("Who are you?")).toBeNull();
    home.unmount();
    render(talk());
    fireEvent.click(screen.getByRole("button", { name: "Any honors?" }));
    await settle();
    cleanup();
    render(<MemoryRouter><AskBox /></MemoryRouter>);
    expect(screen.getByText("Truman Scholarship")).toBeTruthy();
  });
});

describe("the mosaic", () => {
  it.each([.45, .7, .82, 1, 1.33, 1.8, 2.6])("keeps the face in a frame of shape %s", aspect => {
    const { x, y, w, h } = cropFor(aspect);
    expect(w / h).toBeCloseTo(aspect, 5);
    expect(x).toBeGreaterThanOrEqual(0); expect(y).toBeGreaterThanOrEqual(0);
    expect(x + w).toBeLessThanOrEqual(PHOTO.width + .001); expect(y + h).toBeLessThanOrEqual(PHOTO.height + .001);
    // From the hair to the chin, and ear to ear.
    expect(x).toBeLessThanOrEqual(455); expect(x + w).toBeGreaterThanOrEqual(635);
    expect(y).toBeLessThanOrEqual(370); expect(y + h).toBeGreaterThanOrEqual(635);
  });
  it.each([[1027, 1242], [860, 852], [342, 490], [2400, 1000]])("fills a frame of %s by %s with whole, equal squares", (width, height) => {
    const { columns, rows } = gridFor(width, height);
    expect(Number.isInteger(columns) && Number.isInteger(rows)).toBe(true);
    expect(width / columns).toBeGreaterThan(4.9); expect(width / columns).toBeLessThan(11.1);
    // Within a tenth of a pixel of square.
    expect(Math.abs(width / columns - height / rows)).toBeLessThan(.15);
  });
  it("gives each square one color, averaged in light", () => {
    // Two squares of 2 by 2 samples: one flat grey, one half black and half white.
    const row = [90, 90, 0, 255].flatMap(value => [value, value, value, 255]);
    expect([...averages(new Uint8ClampedArray([...row, ...row]), 2, 1, 2)]).toEqual([90, 90, 90, 255, 180, 180, 180, 255]);
  });
});
