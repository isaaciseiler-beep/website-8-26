import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { MemoryRouter } from "react-router-dom";
import AskBox from "@/components/AskBox";
import * as voice from "@/lib/voice";

afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

const ask = (text: string) => {
  render(<MemoryRouter><AskBox /></MemoryRouter>);
  const input = screen.getByRole("textbox", { name: "Ask about Isaac’s work" });
  fireEvent.change(input, { target: { value: text } });
  fireEvent.submit(input.closest("form")!);
};

it("shows a plain written answer with one internal link", async () => {
  const fetcher = vi.fn().mockResolvedValue(new Response(JSON.stringify({
    message: "Isaac works in operations at Summation.",
    sources: [{ id: "x", title: "Out", source: "", url: "https://example.com" }, { id: "bio", title: "About", source: "", url: "/about" }],
  })));
  vi.stubGlobal("fetch", fetcher);
  ask("  What does Isaac do?  ");
  expect(await screen.findByText("Isaac works in operations at Summation.", {}, { timeout: 3000 })).toBeInTheDocument();
  expect(screen.getAllByRole("link").map(link => link.getAttribute("href"))).toEqual(["/about"]);
  expect(JSON.parse(fetcher.mock.calls[0][1].body)).toMatchObject({ brief: true, messages: [{ role: "user", content: "What does Isaac do?" }] });
});

it("ignores an empty question and explains a failed one", async () => {
  const fetcher = vi.fn().mockRejectedValue(new Error("offline"));
  vi.stubGlobal("fetch", fetcher);
  ask("   ");
  expect(fetcher).not.toHaveBeenCalled();
  cleanup();
  ask("Who is Isaac?");
  await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("Something went wrong"), { timeout: 3000 });
});

it("marks focus for the keyboard but not for a click", () => {
  render(<MemoryRouter><AskBox /></MemoryRouter>);
  const input = screen.getByRole("textbox");
  const form = input.closest("form")!;
  fireEvent.pointerDown(input);
  fireEvent.focus(input);
  expect(form).not.toHaveClass("is-keyboard");
  fireEvent.blur(input);
  fireEvent.focus(input);
  expect(form).toHaveClass("is-keyboard");
});

it("starts over when the field is emptied", async () => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify({ message: "Isaac works in operations at Summation." }))));
  ask("What is Isaac working on now?");
  expect(await screen.findByText("Isaac works in operations at Summation.", {}, { timeout: 3000 })).toBeInTheDocument();
  fireEvent.change(screen.getByRole("textbox"), { target: { value: "" } });
  expect(screen.queryByText("Isaac works in operations at Summation.")).not.toBeInTheDocument();
});

it("offers the mic only where the browser can record", () => {
  render(<MemoryRouter><AskBox /></MemoryRouter>);
  expect(screen.queryByRole("button", { name: "Ask out loud" })).not.toBeInTheDocument();
});

it("puts spoken words in the field to check, and explains a blocked microphone", async () => {
  const session = { stop: vi.fn(), cancel: vi.fn(), text: Promise.resolve("Who is Isaac?") };
  const listen = vi.spyOn(voice, "listen").mockReturnValue(session);
  vi.spyOn(voice, "voiceSupported").mockReturnValue(true);
  vi.stubGlobal("matchMedia", () => ({ matches: true }));
  const fetcher = vi.fn();
  vi.stubGlobal("fetch", fetcher);
  render(<MemoryRouter><AskBox /></MemoryRouter>);
  fireEvent.click(screen.getByRole("button", { name: "Ask out loud" }));
  await waitFor(() => expect(screen.getByRole("textbox")).toHaveValue("Who is Isaac?"));
  expect(fetcher).not.toHaveBeenCalled();
  listen.mockReturnValue({ ...session, text: Promise.reject(new voice.VoiceError("denied")) });
  fireEvent.click(screen.getByRole("button", { name: "Ask out loud" }));
  await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("The microphone is blocked"));
});
