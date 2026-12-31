import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { MemoryRouter } from "react-router-dom";
import AskBox, { forgetConversation } from "@/components/AskBox";
import { resetMind } from "@/lib/chatMind";
import * as engines from "@/lib/localEngine";
import { localInstructions, passagesFor } from "@/lib/localNotes";
import * as voice from "@/lib/voice";

const offer = { kind: "webgpu" as const, name: "LFM2.5", size: "about 700 MB", model: "m" };
const reply = vi.fn();
const fetcher = vi.fn();
beforeEach(() => {
  reply.mockReset().mockResolvedValue("Local answer.");
  fetcher.mockReset().mockImplementation(async () => new Response(JSON.stringify({ message: "Hosted answer." })));
  vi.stubGlobal("fetch", fetcher);
  vi.spyOn(engines, "findLocal").mockResolvedValue(offer);
  vi.spyOn(engines, "openLocal").mockImplementation(async () => ({ ask: reply, close: vi.fn() }));
});
afterEach(() => { cleanup(); forgetConversation(); resetMind(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

const open = () => render(<MemoryRouter><AskBox /></MemoryRouter>);
const say = (text: string) => { const box = screen.getByRole("textbox"); fireEvent.change(box, { target: { value: text } }); fireEvent.submit(box.closest("form")!); };
const settled = () => waitFor(() => expect(screen.getByRole("log")).toHaveAttribute("aria-busy", "false"), { timeout: 6000 });
const goLocal = async () => {
  fireEvent.click(await screen.findByRole("button", { name: "This computer" }));
  expect(engines.openLocal).not.toHaveBeenCalled();
  expect(screen.getByText("700 MB download")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: /^Move the AI here/ }));
  await screen.findByText(/New messages stay here/);
};

it("shows no choice where a model can't run", async () => {
  vi.mocked(engines.findLocal).mockResolvedValue(null);
  open();
  await waitFor(() => expect(engines.findLocal).toHaveBeenCalled());
  expect(screen.queryByRole("button", { name: "This computer" })).not.toBeInTheDocument();
});

it("keeps local questions off the network, and out of what the hosted chat sees later", async () => {
  vi.spyOn(voice, "voiceSupported").mockReturnValue(true);
  open();
  await goLocal();
  expect(screen.queryByRole("button", { name: "Ask out loud" })).not.toBeInTheDocument();
  say("My secret question");
  await screen.findByText("Local answer.", {}, { timeout: 6000 });
  await settled();
  expect(fetcher).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Cloud" }));
  say("A public question");
  await screen.findByText("Hosted answer.", {}, { timeout: 6000 });
  const sent = String(fetcher.mock.calls[0][1].body);
  expect(JSON.parse(sent).messages).toEqual([{ role: "user", content: "A public question" }]);
  expect(sent).not.toContain("secret");
}, 20000);

it("never hands a failed local question to the hosted chat", async () => {
  reply.mockRejectedValue(new Error("out of memory"));
  open();
  await goLocal();
  say("What is Isaac like?");
  expect(await screen.findByText("Not delivered", {}, { timeout: 6000 })).toBeInTheDocument();
  expect(fetcher).not.toHaveBeenCalled();
}, 12000);

it("goes back to hosted when the model won't start or is stopped", async () => {
  vi.mocked(engines.openLocal).mockRejectedValueOnce(new Error("no GPU"));
  open();
  fireEvent.click(await screen.findByRole("button", { name: "This computer" }));
  fireEvent.click(screen.getByRole("button", { name: /^Move the AI here/ }));
  expect(await screen.findByText(/Still in the cloud/)).toBeInTheDocument();
  let signal: AbortSignal | undefined;
  vi.mocked(engines.openLocal).mockImplementationOnce((_offer, progress, given) => { signal = given; progress(.34); return new Promise(() => undefined); });
  fireEvent.click(screen.getByRole("button", { name: "This computer" }));
  fireEvent.click(screen.getByRole("button", { name: /^Move the AI here/ }));
  await waitFor(() => expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "34"));
  expect(screen.getByRole("button", { name: "Cloud" })).toHaveAttribute("aria-pressed", "true");
  fireEvent.click(screen.getByRole("button", { name: "Cloud" }));
  expect(signal?.aborted).toBe(true);
  expect(screen.getByRole("button", { name: "This computer" })).toBeInTheDocument();
});

it("offers a model that WebLLM really has, with or without the faster number format", async () => {
  vi.mocked(engines.findLocal).mockRestore();
  const { prebuiltAppConfig } = await import("@mlc-ai/web-llm");
  for (const fast of [true, false]) {
    vi.stubGlobal("navigator", { userAgent: "Mozilla/5.0 (Macintosh)", maxTouchPoints: 0, gpu: { requestAdapter: async () => ({ features: { has: () => fast } }) } });
    const found = await engines.findLocal();
    const listed = prebuiltAppConfig.model_list.find(({ model_id }) => model_id === found?.model);
    expect(listed?.required_features ?? []).toEqual(fast ? ["shader-f16"] : []);
    expect(listed).toBeDefined();
  }
});

it("gives the small model the right passages, short enough to fit", () => {
  expect(passagesFor("What did Isaac do with teachers in Taiwan?")[0].project.id).toBe("fulbright-focus-group-sponsored-by-openai");
  expect(passagesFor("Which states scored highest on AI?")[0].project.id).toBe("artificial-intelligence-in-state-government-index");
  const ranking = localInstructions("Which states scored highest in the AI index?");
  expect(ranking).toContain("Maryland 100, California 87");
  expect(ranking).toContain("Wyoming 1.");
  for (const question of ["Taiwan teachers", "Which states scored highest?", "Tell me about journalism in Australia", "hi"]) expect(localInstructions(question).length).toBeLessThan(9000);
});

it("offers the choice first, answers hosted while it downloads, then switches by itself and says so", async () => {
  let finish = () => {};
  vi.mocked(engines.openLocal).mockImplementationOnce(() => new Promise(resolve => { finish = () => resolve({ ask: reply, close: vi.fn() }); }));
  const shown = vi.fn();
  class Note { static permission = "default"; static requestPermission = vi.fn(async () => "granted"); onclick = null; close() {} constructor(title: string) { shown(title); } }
  vi.stubGlobal("Notification", Note);
  open();
  fireEvent.click(await screen.findByRole("button", { name: "This computer" }));
  expect(Note.requestPermission).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: /^Move the AI here/ }));
  fireEvent.click(await screen.findByRole("button", { name: /^Notify me/ }));
  await screen.findByRole("button", { name: "You’ll get a notification" });
  say("While waiting");
  await screen.findByText("Hosted answer.", {}, { timeout: 6000 });
  await settled();
  vi.spyOn(document, "hidden", "get").mockReturnValue(true);
  await waitFor(() => expect(engines.openLocal).toHaveBeenCalled());
  finish();
  await screen.findByText(/New messages stay here/);
  expect(shown).toHaveBeenCalledTimes(1);
  say("Now private");
  await screen.findByText("Local answer.", {}, { timeout: 6000 });
  expect(fetcher).toHaveBeenCalledTimes(1);
  expect(screen.queryByText(/New messages stay here/)).not.toBeInTheDocument();
  expect(screen.getByRole("button", { name: "This computer" })).toHaveAttribute("aria-pressed", "true");
}, 20000);

it("waits for someone to finish speaking before it switches", async () => {
  let finish = () => {};
  vi.mocked(engines.openLocal).mockImplementationOnce(() => new Promise(resolve => { finish = () => resolve({ ask: reply, close: vi.fn() }); }));
  let heard = (_text: string) => {};
  const cancel = vi.fn();
  vi.spyOn(voice, "voiceSupported").mockReturnValue(true);
  let begin = () => {};
  vi.spyOn(voice, "listen").mockImplementation(({ onStart }) => { begin = onStart; return { stop: vi.fn(), cancel, text: new Promise<string>(resolve => { heard = resolve; }) }; });
  vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
  open();
  fireEvent.click(await screen.findByRole("button", { name: "This computer" }));
  fireEvent.click(screen.getByRole("button", { name: /^Move the AI here/ }));
  await waitFor(() => expect(engines.openLocal).toHaveBeenCalled());
  fireEvent.click(screen.getByRole("button", { name: "Ask out loud" }));
  finish();
  await new Promise(resolve => setTimeout(resolve, 50));
  // The mic starts only once it is allowed, and that must not let the switch through.
  act(() => begin());
  await new Promise(resolve => setTimeout(resolve, 50));
  expect(screen.queryByText(/New messages stay here/)).not.toBeInTheDocument();
  expect(cancel).not.toHaveBeenCalled();
  heard("Hello");
  await screen.findByText(/New messages stay here/);
  expect(screen.getByRole("textbox")).toHaveValue("Hello");
});

it("keeps a failed local message here when it is tried again from the cloud", async () => {
  reply.mockRejectedValueOnce(new Error("out of memory"));
  open();
  await goLocal();
  say("My secret question");
  await screen.findByText("Not delivered", {}, { timeout: 6000 });
  await settled();
  fireEvent.click(screen.getByRole("button", { name: "Cloud" }));
  fireEvent.click(screen.getByRole("button", { name: "Try again" }));
  await screen.findByText("Local answer.", {}, { timeout: 6000 });
  expect(fetcher).not.toHaveBeenCalled();
}, 15000);

it("lets go of a local question when the model has crashed and the visitor moves back", async () => {
  reply.mockReturnValue(new Promise(() => undefined));
  open();
  await goLocal();
  say("Anyone there?");
  await waitFor(() => expect(reply).toHaveBeenCalled());
  fireEvent.click(screen.getByRole("button", { name: "Cloud" }));
  expect(await screen.findByText("Not delivered", {}, { timeout: 6000 })).toBeInTheDocument();
  expect(fetcher).not.toHaveBeenCalled();
}, 12000);

it("still shows the answers to touch, without asking anyone", async () => {
  open();
  await goLocal();
  say("How did Ohio score?");
  expect(await screen.findByRole("slider", {}, { timeout: 6000 })).toHaveAttribute("aria-valuetext", expect.stringContaining("Ohio"));
  expect(fetcher).not.toHaveBeenCalled();
  expect(reply).not.toHaveBeenCalled();
}, 12000);
