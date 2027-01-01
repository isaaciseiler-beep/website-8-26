import { existsSync, readFileSync } from "node:fs";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import AskBox, { forgetConversation } from "@/components/AskBox";
import { OPENING, READY, readyFor } from "@/lib/aboutTalk";
import { ABOUT_PHOTOS } from "@/lib/aboutPhotos";
import { education, honors, roles } from "@/lib/resume";
import { ABOUT_SETS } from "@/lib/suggestions";
import { loadLive } from "@/lib/live";

const talk = (open?: string) => <MemoryRouter><AskBox talk={{ opening: OPENING, ready: READY, open }} /></MemoryRouter>;
/** Everything in the newest answer. A list is written word by word, so no one element holds a whole name. */
const said = () => [...document.querySelectorAll(".ask-reply")].at(-1)!.textContent;
const settle = () => act(async () => { await vi.advanceTimersByTimeAsync(1900); });

// The test clock doesn’t wait for files.
beforeAll(loadLive);

describe("About as a conversation", () => {
  const fetching = vi.fn();
  beforeEach(() => { vi.useFakeTimers(); vi.stubGlobal("fetch", fetching); });
  afterEach(() => { cleanup(); forgetConversation(); fetching.mockReset(); vi.unstubAllGlobals(); vi.useRealTimers(); });

  it("holds the bio in third person and the résumé word for word", () => {
    expect(OPENING.text).toMatch(/^A generalist in AI, operations, and design, now at Summation/);
    [OPENING, ...READY].forEach(({ text }) => expect(text).not.toMatch(/\b(?:I|my|me)\b/));
    expect(READY.map(({ rows }) => rows).filter(Boolean)).toEqual([roles, education, honors]);
    READY.forEach(({ ask, text }) => { expect(ask.split(" ").length).toBeLessThanOrEqual(7); expect(ask + text).not.toMatch(/hillary|scholten/i); expect(ask).toContain("Isaac"); expect(ask + text).not.toMatch(/\b(you|your|my)\b/); });
    expect(new Set(READY.map(({ ask }) => ask)).size).toBe(READY.length);
  });

  it("opens with the bio and gives every question its written answer without the AI", async () => {
    render(talk());
    await act(async () => { await vi.advanceTimersByTimeAsync(4200); });
    OPENING.paragraphs!.slice(1).forEach(line => expect(screen.getByText(line)).toBeTruthy());
    expect(screen.getAllByRole("button", { name: /\?$/ }).map(button => button.textContent)).toEqual(READY.slice(0, 3).map(({ ask }) => ask));
    const rest = [...READY];
    while (rest.length) {
      const button = screen.getAllByRole("button", { name: /\?$/ }).find(one => rest.some(({ ask }) => ask === one.textContent))!;
      const [ready] = rest.splice(rest.findIndex(({ ask }) => ask === button.textContent), 1);
      fireEvent.click(button);
      await settle();
      const answer = [...document.querySelectorAll(".ask-reply")].at(-1)!.textContent!;
      (ready.rows ? ready.rows.map(({ name, full }) => full ?? name) : [ready.text]).forEach(words => expect(answer).toContain(words));
    }
    expect(screen.getAllByRole("button", { name: /\?$/ })).toHaveLength(3);
    expect(fetching.mock.calls.filter(([url]) => url !== "/api/contact")).toEqual([]);
  });

  it("gives the same answer when the question is typed", async () => {
    expect(readyFor("what honors has isaac received", READY)?.id).toBe("honors");
    render(talk());
    const box = screen.getByRole("textbox");
    fireEvent.change(box, { target: { value: "what honors has isaac received" } });
    fireEvent.keyDown(box, { key: "Enter" });
    await settle();
    expect(said()).toContain("Truman Scholarship");
    expect(fetching).not.toHaveBeenCalled();
  });

  it("opens as a live conversation once a visit, with all of the bio there from the start", async () => {
    const page = render(talk());
    const box = () => document.querySelector(".ask-box")!;
    const bio = () => document.querySelector(".ask-words")!.textContent;
    expect(box().getAttribute("data-opening")).toBe("empty");
    expect(bio()).toBe(OPENING.paragraphs!.join(""));
    await act(async () => { await vi.advanceTimersByTimeAsync(1500); });
    expect(box().getAttribute("data-opening")).toBe("writing");
    expect(bio()).toBe(OPENING.paragraphs!.join(""));
    await act(async () => { await vi.advanceTimersByTimeAsync(2600); });
    expect(box().hasAttribute("data-opening")).toBe(false);
    page.unmount();
    render(talk());
    expect(box().hasAttribute("data-opening")).toBe(false);
  });

  it("writes the résumé out in order, one word after another", async () => {
    render(talk("experience"));
    // The dots come first, and the list takes their place.
    for (let step = 0; step < 20; step += 1) await act(async () => { await vi.advanceTimersByTimeAsync(100); });
    const list = [...document.querySelectorAll(".ask-reply[data-list]")].at(-1)!;
    expect(list.hasAttribute("data-words")).toBe(true);
    const turns = [...list.querySelectorAll<HTMLElement>(".ask-word")].map(word => Number(word.style.getPropertyValue("--turn")));
    expect(turns.length).toBeGreaterThan(roles.length * 3);
    expect(turns).toEqual([...new Set(turns)].sort((a, b) => a - b));
    expect(list.querySelectorAll("li")).toHaveLength(roles.length);
  });

  it("finishes at once when the visitor starts typing or tapping", async () => {
    render(talk());
    await act(async () => { await vi.advanceTimersByTimeAsync(400); });
    act(() => { fireEvent.keyDown(document.body, { key: "Escape" }); });
    expect(document.querySelector("[data-opening]")).toBeNull();
    expect(document.querySelectorAll(".ask-flying, .ask-word")).toHaveLength(0);
  });

  it("opens the answer a link asks for", async () => {
    render(talk("experience"));
    await settle();
    expect(said()).toContain("Boehringer Ingelheim");
  });

  it("keeps About's opening off other pages until the visitor speaks", async () => {
    const page = render(talk());
    page.unmount();
    const home = render(<MemoryRouter><AskBox /></MemoryRouter>);
    expect(screen.queryByText("Who is Isaac?")).toBeNull();
    home.unmount();
    render(talk());
    fireEvent.click(screen.getByRole("button", { name: READY[1].ask }));
    await settle();
    cleanup();
    render(<MemoryRouter><AskBox /></MemoryRouter>);
    expect(screen.getByText(READY[1].text)).toBeTruthy();
  });
});

describe("About on a phone", () => {
  const fetching = vi.fn();
  const phone = (open?: string) => <MemoryRouter><AskBox suggestions={ABOUT_SETS} more={{ ready: READY, open }} /></MemoryRouter>;
  beforeEach(() => { vi.useFakeTimers(); vi.stubGlobal("fetch", fetching); });
  afterEach(() => { cleanup(); forgetConversation(); fetching.mockReset(); vi.unstubAllGlobals(); vi.useRealTimers(); });
  const asked = () => fetching.mock.calls.filter(([url]) => !String(url).includes("/api/contact"));

  it("shows no conversation until the first question is tapped, and then answers with the bio", async () => {
    render(phone());
    expect(document.querySelector(".ask-row")).toBeNull();
    fireEvent.click(screen.getAllByRole("button", { name: OPENING.ask })[0]);
    await act(async () => { await vi.advanceTimersByTimeAsync(4000); });
    expect(document.querySelector(".ask-words")!.textContent).toBe(OPENING.paragraphs!.join(""));
    expect(asked()).toHaveLength(0);
  });

  it("opens the answer a link asks for, even one that isn't on show", async () => {
    render(phone("honors"));
    await act(async () => { await vi.advanceTimersByTimeAsync(4000); });
    expect(said()).toContain("Truman Scholarship");
    expect(asked()).toHaveLength(0);
  });
});

describe("the photos beside it", () => {
  it("are four, each with a crop, a description and its light copies, and carry no camera or location data", () => {
    expect(ABOUT_PHOTOS).toHaveLength(4);
    ABOUT_PHOTOS.forEach(({ src, alt, focus }) => {
      expect(focus).toMatch(/^\d+% \d+%$/);
      expect(alt).toMatch(/^Isaac Seiler /);
      [960, 1600].forEach(width => expect(existsSync(`public${src.replace(".jpg", `-${width}.avif`)}`)).toBe(true));
      expect(readFileSync(`public${src}`).includes("Exif")).toBe(false);
    });
  });
});

it("gives search engines the same four photos", async () => {
  const { ABOUT_PHOTOS } = await import("@/lib/aboutPhotos");
  const { PORTRAITS } = await import("@/lib/siteIdentity.mjs");
  expect(ABOUT_PHOTOS.map(({ src, alt }) => ({ src, alt }))).toEqual(PORTRAITS);
});
