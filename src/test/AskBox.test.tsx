import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { MemoryRouter } from "react-router-dom";
import AskBox, { forgetConversation } from "@/components/AskBox";
import * as voice from "@/lib/voice";

afterEach(() => { cleanup(); forgetConversation(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

const input = () => screen.getByRole("textbox");
const ask = (text: string) => {
  render(<MemoryRouter><AskBox /></MemoryRouter>);
  const input = screen.getByRole("textbox", { name: "Ask about Isaac’s work" });
  fireEvent.change(input, { target: { value: text } });
  fireEvent.submit(input.closest("form")!);
};

it("shows a plain written answer with cards for the pages it names", async () => {
  const fetcher = vi.fn().mockResolvedValue(new Response(JSON.stringify({
    message: "Isaac works in operations at Summation.",
    previews: [{ url: "/about", title: "About Isaac Seiler", site: "seiler.page" }, { url: "https://www.reuters.com/a", title: "A story", site: "Reuters" }],
  })));
  vi.stubGlobal("fetch", fetcher);
  ask("  What does Isaac do?  ");
  expect(await screen.findByText("Isaac works in operations at Summation.", {}, { timeout: 3000 })).toBeInTheDocument();
  expect(input()).toHaveValue("");
  await screen.findByRole("link", { name: /A story/ }, { timeout: 3000 });
  expect(screen.getAllByRole("link").map(link => [link.getAttribute("href"), link.getAttribute("target")])).toEqual([["/about", null], ["https://www.reuters.com/a", "_blank"]]);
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

it("fills in a real question when clicked, and never over someone's own words", () => {
  render(<MemoryRouter><AskBox prompt="Ask about testing for OpenAI" question="What did Isaac test for OpenAI?" /></MemoryRouter>);
  fireEvent.pointerDown(input());
  expect(input()).toHaveValue("What did Isaac test for OpenAI?");
  fireEvent.keyDown(input(), { key: "Backspace" });
  expect(input()).toHaveValue("");
  fireEvent.change(input(), { target: { value: "Hi" } });
  fireEvent.pointerDown(input());
  expect(input()).toHaveValue("Hi");
});

it("sends a note from inside the conversation, and keeps it when sending fails", async () => {
  let works = false;
  const fetcher = vi.fn(async (url: string) => url === "/api/chat"
    ? new Response(JSON.stringify({ message: "Sure.", contact: "form" }))
    : new Response(JSON.stringify(works ? { sent: true } : { error: "no" }), { status: works ? 200 : 503 }));
  vi.stubGlobal("fetch", fetcher);
  ask("Email Isaac");
  const message = await screen.findByLabelText("Your message", {}, { timeout: 4000 });
  fireEvent.change(screen.getByLabelText("Your name"), { target: { value: "Dana" } });
  fireEvent.change(screen.getByLabelText("Your email"), { target: { value: "dana@example.com" } });
  fireEvent.change(message, { target: { value: "Can we talk?" } });
  fireEvent.submit(message.closest("form")!);
  await screen.findByText(/That didn’t send/);
  expect(message).toHaveValue("Can we talk?");
  works = true;
  fireEvent.submit(message.closest("form")!);
  expect(await screen.findByText(/^Sent\. When Isaac writes back/, {}, { timeout: 4000 })).toBeInTheDocument();
  expect(screen.queryByLabelText("Your message")).not.toBeInTheDocument();
}, 12000);

it("sends a longer reply as separate texts, reacts, and keeps the conversation on the next page", async () => {
  const fetcher = vi.fn(async () => new Response(JSON.stringify({ message: "One thing. Another thing.", parts: ["One thing.", "Another thing."], reaction: "heart" })));
  vi.stubGlobal("fetch", fetcher);
  ask("Thanks!");
  await screen.findByRole("img", { name: "The chat loved this" }, { timeout: 3000 });
  await screen.findByText("One thing.", {}, { timeout: 3000 });
  expect(await screen.findByText("Another thing.", {}, { timeout: 3000 })).toBeInTheDocument();
  expect(screen.getByText("Read")).toBeInTheDocument();
  await waitFor(() => expect(screen.getByRole("log")).toHaveAttribute("aria-busy", "false"));
  cleanup();
  ask("And then?");
  expect(screen.getByText("One thing.")).toBeInTheDocument();
  const { messages } = JSON.parse((fetcher.mock.calls[1] as unknown as [string, { body: string }])[1].body);
  expect(messages.map((message: { content: string }) => message.content)).toEqual(["Thanks!", "One thing. Another thing.", "And then?"]);
}, 12000);

it("sends what was said out loud as a voice message, unless it was edited", async () => {
  const sound = { url: "blob:x", seconds: 2, peaks: [.2, 1, .4] };
  vi.spyOn(voice, "listen").mockReturnValue({ stop: vi.fn(), cancel: vi.fn(), text: Promise.resolve("Who is Isaac?"), sound: () => sound });
  vi.spyOn(voice, "voiceSupported").mockReturnValue(true);
  vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ message: "Hi." }))));
  render(<MemoryRouter><AskBox /></MemoryRouter>);
  fireEvent.click(screen.getByRole("button", { name: "Ask out loud" }));
  await waitFor(() => expect(input()).toHaveValue("Who is Isaac?"));
  fireEvent.submit(input().closest("form")!);
  expect(screen.getByRole("button", { name: "Play your voice message" })).toBeInTheDocument();
  expect(screen.getByText("Who is Isaac?")).toBeInTheDocument();
});
