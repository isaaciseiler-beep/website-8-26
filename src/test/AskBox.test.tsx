import { WORK_SETS } from "@/lib/suggestions";
import { cleanup, fireEvent, render, screen, waitFor, configure } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { MemoryRouter } from "react-router-dom";
import AskBox, { forgetConversation, startAfresh } from "@/components/AskBox";
import { answerNote, movesOn, startNote } from "@/lib/noteToIsaac";
import * as voice from "@/lib/voice";

// An answer comes about a second after its question.
configure({ asyncUtilTimeout: 4000 });

afterEach(() => { cleanup(); forgetConversation(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

const input = () => screen.getByRole("textbox");
const ask = (text: string) => {
  render(<MemoryRouter><AskBox /></MemoryRouter>);
  const input = screen.getByRole("textbox", { name: "Ask anything about Isaac" });
  fireEvent.change(input, { target: { value: text } });
  fireEvent.submit(input.closest("form")!);
};

it("shows a plain written answer with cards for the pages it names", async () => {
  const fetcher = vi.fn().mockResolvedValue(new Response(JSON.stringify({
    message: "Isaac works in operations at Summation.",
    previews: [{ url: "https://www.reuters.com/a", title: "A story", site: "Reuters" }, { url: "/about", title: "About Isaac Seiler", site: "seiler.page" }],
  })));
  vi.stubGlobal("fetch", fetcher);
  ask("  What is Isaac curious about?  ");
  expect(await screen.findByText("Isaac works in operations at Summation.", {}, { timeout: 5000 })).toBeInTheDocument();
  expect(input()).toHaveValue("");
  await screen.findByRole("link", { name: /A story/ }, { timeout: 5000 });
  expect(screen.getAllByRole("link").map(link => [link.getAttribute("href"), link.getAttribute("target")])).toEqual([["https://www.reuters.com/a", "_blank"]]);
  expect(JSON.parse(fetcher.mock.calls[0][1].body)).toMatchObject({ brief: true, messages: [{ role: "user", content: "What is Isaac curious about?" }] });
});

it("ignores an empty question and explains a failed one", async () => {
  const fetcher = vi.fn().mockRejectedValue(new Error("offline"));
  vi.stubGlobal("fetch", fetcher);
  ask("   ");
  expect(fetcher).not.toHaveBeenCalled();
  cleanup();
  ask("What is Isaac like?");
  const again = await screen.findByRole("button", { name: "Try again" }, { timeout: 5000 });
  expect(screen.getByText("What is Isaac like?")).toBeInTheDocument();
  fetcher.mockResolvedValue(new Response(JSON.stringify({ message: "Isaac works at Summation." })));
  await waitFor(() => expect(again).toBeEnabled());
  fireEvent.click(again);
  expect(await screen.findByText("Isaac works at Summation.", {}, { timeout: 5000 })).toBeInTheDocument();
  expect(screen.getAllByText("What is Isaac like?")).toHaveLength(1);
  expect(screen.queryByText("Not delivered")).not.toBeInTheDocument();
});

it("keeps the conversation, and sends no more of it than the server takes", async () => {
  let count = 0;
  const fetcher = vi.fn(async () => new Response(JSON.stringify({ message: `Reply ${count += 1}` })));
  vi.stubGlobal("fetch", fetcher);
  ask("Question 1");
  await screen.findByText("Reply 1", {}, { timeout: 5000 });
  for (let turn = 2; turn <= 9; turn++) {
    await waitFor(() => expect(screen.getByRole("log")).toHaveAttribute("aria-busy", "false"));
    fireEvent.change(input(), { target: { value: `Question ${turn}` } });
    fireEvent.submit(input().closest("form")!);
    await screen.findByText(`Reply ${turn}`, {}, { timeout: 5000 });
  }
  expect(screen.getByText("Reply 1")).toBeInTheDocument();
  const { messages } = JSON.parse((fetcher.mock.calls[8] as unknown as [string, { body: string }])[1].body);
  expect(messages.map((message: { content: string }) => message.content)).toEqual([...[2, 3, 4, 5, 6, 7, 8].flatMap(turn => [`Question ${turn}`, `Reply ${turn}`]), "Question 9"]);
}, 45000);

it("offers the mic only where the browser can record", () => {
  render(<MemoryRouter><AskBox /></MemoryRouter>);
  expect(screen.queryByRole("button", { name: "Ask out loud" })).not.toBeInTheDocument();
});

it("puts spoken words in the field to check, and explains a blocked microphone", async () => {
  const session = { stop: vi.fn(), cancel: vi.fn(), text: Promise.resolve("What is Isaac like?") };
  const listen = vi.spyOn(voice, "listen").mockReturnValue(session);
  vi.spyOn(voice, "voiceSupported").mockReturnValue(true);
  vi.stubGlobal("matchMedia", () => ({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
  const fetcher = vi.fn();
  vi.stubGlobal("fetch", fetcher);
  render(<MemoryRouter><AskBox /></MemoryRouter>);
  fireEvent.click(screen.getByRole("button", { name: "Ask out loud" }));
  await waitFor(() => expect(screen.getByRole("textbox")).toHaveValue("What is Isaac like?"));
  expect(fetcher).not.toHaveBeenCalled();
  listen.mockReturnValue({ ...session, text: Promise.reject(new voice.VoiceError("denied")) });
  fireEvent.click(screen.getByRole("button", { name: "Ask out loud" }));
  await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("The microphone is blocked"));
});

it("sends a tapped suggestion and answers it without the AI, then gives way", async () => {
  const fetcher = vi.fn();
  vi.stubGlobal("fetch", fetcher);
  render(<MemoryRouter><AskBox suggestions={WORK_SETS} /></MemoryRouter>);
  const [first] = WORK_SETS[0].ready;
  expect(document.querySelector(".ask-box-prompt")).toBeNull();
  expect(input()).toHaveAccessibleName("Ask anything about Isaac");
  fireEvent.pointerDown(input());
  expect(input()).toHaveValue("");
  fireEvent.click(screen.getByRole("button", { name: first.ask }));
  expect(await screen.findByText(first.text)).toBeInTheDocument();
  expect(screen.getByRole("group", { name: "Questions to ask", hidden: true })).toHaveAttribute("data-away");
  expect(fetcher).not.toHaveBeenCalled();
});

it("points to the visitor's own mail when the site can't send a note", async () => {
  vi.stubGlobal("fetch", vi.fn(async (url: string) => new Response(JSON.stringify(url === "/api/chat" ? { message: "Sure.", contact: "form" } : { ready: false }))));
  ask("Email Isaac");
  expect(await screen.findByRole("link", { name: "Use your own email" }, { timeout: 5000 })).toHaveAttribute("href", "mailto:isaaciseiler@gmail.com");
  expect(screen.queryByText(/What’s your name/)).toBeNull();
});

it("takes a note to Isaac one question at a time, and keeps it when sending fails", async () => {
  let works = false;
  const fetcher = vi.fn(async (url: string, _init?: { body: string }) => url === "/api/chat"
    ? new Response(JSON.stringify({ message: "Sure.", contact: "form" }))
    : !_init?.body ? new Response(JSON.stringify({ ready: true }))
    : new Response(JSON.stringify(works ? { sent: true } : { error: "no" }), { status: works ? 200 : 503 }));
  vi.stubGlobal("fetch", fetcher);
  const say = async (text: string, next: RegExp) => {
    await waitFor(() => expect(screen.getByRole("log")).toHaveAttribute("aria-busy", "false"), { timeout: 4000 });
    fireEvent.change(input(), { target: { value: text } });
    fireEvent.submit(input().closest("form")!);
    await screen.findByText(next, {}, { timeout: 4000 });
  };
  ask("Email Isaac");
  await screen.findByText(/What’s your name/, {}, { timeout: 4000 });
  await say("I'm Dana", /Thanks, Dana/);
  await say("dana at example", /full email address/);
  await say("dana@example.com", /What would you like to say/);
  await say("Can we talk?", /Ready to send/);
  expect(screen.getByText("Dana, dana@example.com")).toBeInTheDocument();
  await waitFor(() => expect(screen.getByRole("log")).toHaveAttribute("aria-busy", "false"));
  fireEvent.click(screen.getAllByRole("button", { name: "Send" }).find(button => !button.closest("form"))!);
  await screen.findByText(/That didn’t send/, {}, { timeout: 4000 });
  works = true;
  await waitFor(() => expect(screen.getByRole("log")).toHaveAttribute("aria-busy", "false"));
  fireEvent.click(screen.getByRole("button", { name: "Try again" }));
  expect(await screen.findByText(/^Sent\. When Isaac writes back/, {}, { timeout: 4000 })).toBeInTheDocument();
  // The AI saw only the first request, and the same note went both times.
  const notes = fetcher.mock.calls.filter(([url]) => url === "/api/contact").filter(([, init]) => init?.body).map(([, init]) => JSON.parse(init!.body));
  expect(fetcher.mock.calls.filter(([url]) => url === "/api/chat")).toHaveLength(1);
  expect(notes[0]).toMatchObject({ name: "Dana", email: "dana@example.com", message: "Can we talk?" });
  expect(notes[1].id).toBe(notes[0].id);
}, 30000);

it("lets go of a note at any point", () => {
  const draft = { ...startNote(), step: "email" as const, name: "Dana" };
  for (const text of ["never mind", "cancel", "actually, forget it"]) expect(answerNote(draft, text).draft).toBeNull();
  expect(answerNote({ ...draft, step: "message" }, "Never mind the gap is my favorite sign").draft?.message).toContain("Never mind the gap");
  expect(movesOn("name", "What has Isaac worked on?")).toBe(true);
  expect(answerNote({ ...draft, step: "review", email: "a@b.co", message: "Hi" }, "yes").send).toBe(true);
  expect(answerNote({ ...draft, editing: true }, "new@example.com").draft).toMatchObject({ step: "review", email: "new@example.com" });
});

it("sends a longer reply as separate texts, reacts, and keeps the conversation when the box is drawn again", async () => {
  const fetcher = vi.fn(async () => new Response(JSON.stringify({ message: "One thing. Another thing.", parts: ["One thing.", "Another thing."], reaction: "heart" })));
  vi.stubGlobal("fetch", fetcher);
  ask("Thanks!");
  await screen.findByRole("img", { name: "The chat loved this" }, { timeout: 5000 });
  await screen.findByText("One thing.", {}, { timeout: 5000 });
  expect(await screen.findByText("Another thing.", {}, { timeout: 5000 })).toBeInTheDocument();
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
  vi.spyOn(voice, "listen").mockReturnValue({ stop: vi.fn(), cancel: vi.fn(), text: Promise.resolve("What is Isaac like?"), sound: () => sound });
  vi.spyOn(voice, "voiceSupported").mockReturnValue(true);
  vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ message: "Hi." }))));
  render(<MemoryRouter><AskBox /></MemoryRouter>);
  fireEvent.click(screen.getByRole("button", { name: "Ask out loud" }));
  await waitFor(() => expect(input()).toHaveValue("What is Isaac like?"));
  fireEvent.submit(input().closest("form")!);
  expect(screen.getByRole("button", { name: "Play your voice message" })).toBeInTheDocument();
  expect(screen.getByText("What is Isaac like?")).toBeInTheDocument();
});

it("answers two quick messages together, and lets go of the first reply", async () => {
  const waiting: Array<(value: Response) => void> = [];
  const fetcher = vi.fn((_url: string, _init: { body: string }) => new Promise<Response>(resolve => { waiting.push(resolve); }));
  vi.stubGlobal("fetch", fetcher);
  ask("What is Isaac like?");
  fireEvent.change(input(), { target: { value: "And what do they cook?" } });
  fireEvent.submit(input().closest("form")!);
  expect(JSON.parse(fetcher.mock.calls[1][1].body).messages).toEqual([{ role: "user", content: "What is Isaac like?\nAnd what do they cook?" }]);
  waiting[0](new Response(JSON.stringify({ message: "The first reply." })));
  waiting[1](new Response(JSON.stringify({ message: "Both, answered." })));
  expect(await screen.findByText("Both, answered.", {}, { timeout: 5000 })).toBeInTheDocument();
  expect(screen.queryByText("The first reply.")).not.toBeInTheDocument();
  await waitFor(() => expect(screen.getByRole("log")).toHaveAttribute("aria-busy", "false"));
}, 12000);

it("shows the written answer the server recognized, and says which ones it has had", async () => {
  const fetcher = vi.fn().mockResolvedValue(new Response(JSON.stringify({ message: "Fallback words.", answer: "one_state" })));
  vi.stubGlobal("fetch", fetcher);
  ask("is my home state of Ohio any good at this?");
  expect(await screen.findByRole("slider", {}, { timeout: 6000 })).toHaveAttribute("aria-valuetext", expect.stringMatching(/^Ohio/));
  expect(screen.queryByText("Fallback words.")).toBeNull();
  fetcher.mockResolvedValue(new Response(JSON.stringify({ message: "Plain words.", answer: "not_a_real_one" })));
  fireEvent.change(input(), { target: { value: "and another thing entirely" } });
  fireEvent.submit(input().closest("form")!);
  expect(await screen.findByText("Plain words.", {}, { timeout: 6000 })).toBeInTheDocument();
  expect(JSON.parse(fetcher.mock.calls.at(-1)![1].body).shown).toEqual(["How did Isaac score each state on AI?"]);
}, 15000);

it("starts with an empty chat on another page, and leaves a late answer behind", async () => {
  let arrive = (_: Response) => {};
  vi.stubGlobal("fetch", vi.fn(() => new Promise<Response>(resolve => { arrive = resolve; })));
  ask("What is Isaac like?");
  // The new page is drawn before the old one goes.
  startAfresh();
  const next = render(<MemoryRouter><div data-testid="next"><AskBox /></div></MemoryRouter>);
  expect(screen.getByTestId("next").querySelector(".ask-row")).toBeNull();
  arrive(new Response(JSON.stringify({ message: "A late answer." })));
  await new Promise(resolve => setTimeout(resolve, 2500));
  expect(screen.getByTestId("next").textContent).not.toContain("A late answer.");
  cleanup();
  render(<MemoryRouter><AskBox /></MemoryRouter>);
  expect(document.querySelector(".ask-row")).toBeNull();
  next.unmount();
}, 12000);
