import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import AskBox, { forgetConversation } from "@/components/AskBox";
import { OPENING, READY, readyFor } from "@/lib/aboutTalk";
import { ABOUT_PHOTOS } from "@/lib/aboutPhotos";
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
    READY.forEach(({ ask, text }) => { expect(ask.split(" ").length).toBeLessThanOrEqual(7); expect(ask + text).not.toMatch(/hillary|scholten/i); });
    expect(new Set(READY.map(({ ask }) => ask)).size).toBe(READY.length);
  });

  it("opens with the bio and gives every question its written answer without the AI", async () => {
    render(talk());
    PROFILE_BIO.slice(1).forEach(line => expect(screen.getByText(line)).toBeTruthy());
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
    expect(fetching).not.toHaveBeenCalled();
  });

  it("gives the same answer when the question is typed", async () => {
    expect(readyFor("what honors have you received", READY)?.id).toBe("honors");
    render(talk());
    const box = screen.getByRole("textbox");
    fireEvent.change(box, { target: { value: "what honors have you received" } });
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
    fireEvent.click(screen.getByRole("button", { name: READY[0].ask }));
    await settle();
    cleanup();
    render(<MemoryRouter><AskBox /></MemoryRouter>);
    expect(screen.getByText(READY[0].text)).toBeTruthy();
  });
});

describe("the photos beside it", () => {
  it("are four, each with a crop position, and a description once there is a file", () => {
    expect(ABOUT_PHOTOS).toHaveLength(4);
    ABOUT_PHOTOS.forEach(({ src, alt, focus }) => { expect(focus).toMatch(/^\d+% \d+%$/); if (src) expect(alt).not.toBe(""); });
  });
});
