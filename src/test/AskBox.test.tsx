import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { MemoryRouter } from "react-router-dom";
import AskBox from "@/components/AskBox";
import * as voice from "@/lib/voice";

afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

const input = () => screen.getByRole("textbox");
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
  expect(input()).toHaveValue("");
  await screen.findByRole("link", {}, { timeout: 2000 });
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
  const again = await screen.findByRole("button", { name: "Try again" }, { timeout: 3000 });
  expect(screen.getByText("Who is Isaac?")).toBeInTheDocument();
  fetcher.mockResolvedValue(new Response(JSON.stringify({ message: "Isaac works at Summation." })));
  await waitFor(() => expect(again).toBeEnabled());
  fireEvent.click(again);
  expect(await screen.findByText("Isaac works at Summation.", {}, { timeout: 3000 })).toBeInTheDocument();
  expect(screen.getAllByText("Who is Isaac?")).toHaveLength(1);
  expect(screen.queryByText("Not delivered")).not.toBeInTheDocument();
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

it("keeps the conversation, and sends no more of it than the server takes", async () => {
  let count = 0;
  const fetcher = vi.fn(async () => new Response(JSON.stringify({ message: `Reply ${count += 1}` })));
  vi.stubGlobal("fetch", fetcher);
  ask("Question 1");
  await screen.findByText("Reply 1", {}, { timeout: 3000 });
  for (let turn = 2; turn <= 6; turn++) {
    await waitFor(() => expect(screen.getByRole("log")).toHaveAttribute("aria-busy", "false"));
    fireEvent.change(input(), { target: { value: `Question ${turn}` } });
    fireEvent.submit(input().closest("form")!);
    await screen.findByText(`Reply ${turn}`, {}, { timeout: 3000 });
  }
  expect(screen.getByText("Reply 1")).toBeInTheDocument();
  const { messages } = JSON.parse((fetcher.mock.calls[5] as unknown as [string, { body: string }])[1].body);
  expect(messages.map((message: { content: string }) => message.content)).toEqual(["Question 2", "Reply 2", "Question 3", "Reply 3", "Question 4", "Reply 4", "Question 5", "Reply 5", "Question 6"]);
}, 20000);

it("offers the mic only where the browser can record", () => {
  render(<MemoryRouter><AskBox /></MemoryRouter>);
  expect(screen.queryByRole("button", { name: "Ask out loud" })).not.toBeInTheDocument();
});

it("puts spoken words in the field to check, and explains a blocked microphone", async () => {
  const session = { stop: vi.fn(), cancel: vi.fn(), text: Promise.resolve("Who is Isaac?") };
  const listen = vi.spyOn(voice, "listen").mockReturnValue(session);
  vi.spyOn(voice, "voiceSupported").mockReturnValue(true);
  vi.stubGlobal("matchMedia", () => ({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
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
