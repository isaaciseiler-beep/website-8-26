import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { MemoryRouter } from "react-router-dom";
import AskBox, { forgetConversation } from "@/components/AskBox";
import { resetMind } from "@/lib/chatMind";
import * as engines from "@/lib/localEngine";
import { holdsUp, planLocal, subjectOf } from "@/lib/localNotes";
import { PUBLISHED_BRIEFS } from "../../server/written";
import { OPENING, READY } from "@/lib/aboutTalk";
import { projectAsks, typedAnswer } from "@/lib/suggestions";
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
afterEach(() => { cleanup(); localStorage.clear(); forgetConversation(); resetMind(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

const open = () => render(<MemoryRouter><AskBox /></MemoryRouter>);
const say = (text: string) => { const box = screen.getByRole("textbox"); fireEvent.change(box, { target: { value: text } }); fireEvent.submit(box.closest("form")!); };
const settled = () => waitFor(() => expect(screen.getByRole("log")).toHaveAttribute("aria-busy", "false"), { timeout: 6000 });
/** The offer comes once, after the first answer. */
const offered = async (first = "Who is Isaac?") => { say(first); return screen.findByText(/^Want to chat privately/, {}, { timeout: 8000 }); };
const flip = () => fireEvent.click(screen.getByRole("switch", { name: /^Run the AI on this computer/ }));
/** The button by the mic, then the switch in the text pane. */
const change = async () => { fireEvent.click(await screen.findByRole("button", { name: /Change$/ }, { timeout: 6000 })); flip(); };
const goLocal = async () => {
  await offered();
  expect(engines.openLocal).not.toHaveBeenCalled();
  flip();
  await screen.findByText(/on your computer now/, {}, { timeout: 8000 });
  await waitFor(() => expect(screen.queryByText(/^Want to chat privately/)).not.toBeInTheDocument());
  fetcher.mockClear();
};

it("shows no choice where a model can't run", async () => {
  vi.mocked(engines.findLocal).mockResolvedValue(null);
  open();
  await waitFor(() => expect(engines.findLocal).toHaveBeenCalled());
  say("Who is Isaac?");
  await settled();
  await new Promise(resolve => setTimeout(resolve, 4500));
  expect(screen.queryByText(/^Want to chat privately/)).not.toBeInTheDocument();
  expect(screen.queryByRole("button", { name: /Change$/ })).not.toBeInTheDocument();
}, 15000);

it("keeps local questions off the network, and out of what the hosted chat sees later", async () => {
  vi.spyOn(voice, "voiceSupported").mockReturnValue(true);
  open();
  await goLocal();
  expect(screen.queryByRole("button", { name: "Ask out loud" })).not.toBeInTheDocument();
  say("My secret question");
  await screen.findByText("Local answer.", {}, { timeout: 6000 });
  await settled();
  expect(fetcher).not.toHaveBeenCalled();
  await change();
  say("A public question");
  await screen.findByText("Hosted answer.", {}, { timeout: 6000 });
  const sent = String(fetcher.mock.calls[0][1].body);
  expect(JSON.parse(sent).messages.filter(({ role }: { role: string }) => role === "user").map(({ content }: { content: string }) => content)).toEqual(["Who is Isaac?", "A public question"]);
  expect(sent).not.toContain("secret");
}, 20000);

it("offers what follows from an answer written on the computer, on About too", async () => {
  reply.mockResolvedValue("There were 20 educators in the Taiwan lab.");
  render(<MemoryRouter><AskBox talk={{ opening: OPENING, ready: READY }} /></MemoryRouter>);
  say("What did Isaac study?");
  await settled();
  await change();
  await screen.findByText(/on your computer now/, {}, { timeout: 8000 });
  fetcher.mockClear();
  say("How many teachers were in the Taiwan lab?");
  await screen.findByText(/^There were 20 educators/, {}, { timeout: 6000 });
  await settled();
  const own = projectAsks("fulbright-focus-group-sponsored-by-openai").map(({ ask }) => ask);
  await waitFor(() => { const asks = screen.getAllByRole("button", { name: /\?$/ }).map(button => button.textContent!); expect(asks).toHaveLength(3); for (const ask of asks) expect(own).toContain(ask); }, { timeout: 3000 });
  expect(fetcher).not.toHaveBeenCalled();
}, 25000);

it("never hands a failed local question to the hosted chat", async () => {
  reply.mockRejectedValue(new Error("out of memory"));
  open();
  await goLocal();
  say("Tell me a bedtime story");
  expect(await screen.findByText("Not delivered", {}, { timeout: 6000 })).toBeInTheDocument();
  expect(fetcher).not.toHaveBeenCalled();
}, 12000);

it("goes back to hosted when the model won't start or is stopped", async () => {
  vi.mocked(engines.openLocal).mockRejectedValueOnce(new Error("no GPU"));
  open();
  await offered();
  flip();
  expect(await screen.findByText(/still in the cloud/, {}, { timeout: 8000 })).toBeInTheDocument();
  let signal: AbortSignal | undefined;
  vi.mocked(engines.openLocal).mockImplementationOnce((_offer, progress, given) => { signal = given; progress(.34); return new Promise(() => undefined); });
  await change();
  await waitFor(() => expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "34"));
  expect(screen.getByText("34%")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: /moving to this computer/ })).toBeInTheDocument();
  flip();
  expect(signal?.aborted).toBe(true);
  expect(screen.getByRole("button", { name: /runs in the cloud/ })).toBeInTheDocument();
}, 25000);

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

const plan = (...said: string[]) => planLocal(said.map((content, at) => ({ role: at % 2 ? "assistant" as const : "user" as const, content })));
const text = (...said: string[]) => { const made = plan(...said); return "reply" in made ? made.reply.message : undefined; };
const read = (...said: string[]) => { const made = plan(...said); return "reply" in made ? "" : made.instructions; };

it("uses the site's own answers where it has them, so the small model can't mix them up", () => {
  expect(text("What did Isaac do in Taiwan?")).toMatch(/20 educators in Taiwan/);
  expect(text("What did Isaac do at OpenAI?")).toMatch(/ChatGPT Lab cohort/);
  expect(text("Which states scored highest in the AI index?")).toMatch(/Maryland \(100\)/);
  expect(text("hey, who is this?")).toMatch(/^I’m the chat on Isaac’s site/);
  // The site says nothing about it, so nothing is made up.
  for (const question of ["Does Isaac know Python?", "Is Isaac a good cook?", "What's Isaac's favorite food?", "What languages does Isaac speak?"]) expect(text(question)).toMatch(/don’t know|beyond me|No idea/);
});

it("gives the small model one subject at a time, short enough to fit", () => {
  expect(subjectOf("What did teachers in Taiwan complain about?")?.id).toBe("fulbright-focus-group-sponsored-by-openai");
  const taiwan = read("How many teachers were in the Taiwan lab?");
  expect(taiwan).toContain("Facts about Leading AI Literacy Efforts in Taiwan");
  expect(taiwan).not.toMatch(/Summation|Boehringer|Congress/);
  expect(read("What did Isaac do in Taiwan?", "A lab.", "How long did that take?")).toContain("Literacy Efforts in Taiwan");
  for (const question of ["Can you explain photosynthesis?", "What is a state government?", "Who was Einstein and what did he discover?"]) expect(read(question)).toContain("This question isn't about Isaac");
  for (const question of ["How did Ohio and Texas compare in the AI index?", "What did the thesis conclude about AI?", "Which ChatGPT products did Isaac test?", "How many constituent cases did the office handle?"]) { expect(read(question)).toContain("Facts about"); expect(read(question).length).toBeLessThan(6000); }
});

it("gets the questions right that it once got wrong", () => {
  const taiwan = ["What did Isaac do in Taiwan?", PUBLISHED_BRIEFS["fulbright-focus-group-sponsored-by-openai"]];
  expect(text("What did teachers in Taiwan complain about?")).toMatch(/^I’m not sure about that part/);
  expect(text("When did Isaac work at the DCCC?")).toBe("The résumé says 2022: DCCC, Communications.");
  expect(text(...taiwan, "What did Isaac do in Taiwan?")).toBe(taiwan[1]);
  expect(typedAnswer("Which reporters covered the child labor story?")?.ask).toBe("Who covered Isaac’s child labor story?");
  expect(typedAnswer("Which ChatGPT products did Isaac test?")?.view).toBe("products");
  expect(text("How long has Isaac been at Summation?")).toMatch(/2026 to now/);
  expect(read(...taiwan, "How long did that take?")).toContain("Facts about Leading AI Literacy");
  expect(read(...taiwan, "Why is the sky blue?")).toContain("This question isn't about Isaac");
  // The project pages are written as "I".
  expect(read("How many teachers were in the Taiwan lab?").split("Facts about")[1]).not.toMatch(/\b(?:I|my|me)\b/);
});

it("throws out a reply its notes don't back", () => {
  const notes = "Isaac led a six-session lab for 20 educators in Taiwan with OpenAI.";
  for (const right of ["The lab had 20 educators in Taiwan.", "He led the lab with OpenAI."]) expect(holdsUp(right, notes)).toBe(true);
  for (const wrong of ["The lab had 25 educators.", "Isaac ran it with Google.", "This is Isaac.", "In my work I led it."]) expect(holdsUp(wrong, notes)).toBe(false);
  const made = plan("How many teachers were in the Taiwan lab?");
  if ("reply" in made) throw new Error("The model should have been asked");
  expect(made.finish("There were 20 teachers.").message).toBe("There were 20 teachers.");
  expect(made.finish("There were 300 teachers.").message).toMatch(/20 educators/);
  expect(made.finish("The notes don't say.").message).toMatch(/^I’m not sure about that part/);
  for (const wrong of ["The lab lasted six weeks.", "It took a year.", "Many people in my community were skeptical.", "I led it."]) expect(holdsUp(wrong, notes)).toBe(false);
  expect(holdsUp("It had 6 sessions.", notes)).toBe(true);
  // A picture on a card would be fetched from a server.
  expect(JSON.stringify(plan("Show me the Portugal photos"))).not.toMatch(/image/);
});

it("starts straight away when its files are already here, and waits for another click if they have gone", async () => {
  vi.mocked(engines.findLocal).mockResolvedValue({ ...offer, saved: true });
  const saved = vi.spyOn(engines, "isSaved").mockResolvedValueOnce(false);
  localStorage.setItem("chat-offered", "1");
  open();
  say("Who is Isaac?");
  await change();
  expect(await screen.findByRole("switch", { name: /Downloads 700 MB once/ })).toBeInTheDocument();
  expect(engines.openLocal).not.toHaveBeenCalled();
  cleanup(); forgetConversation(); resetMind();
  saved.mockResolvedValue(true);
  open();
  say("Who is Isaac?");
  await change();
  await screen.findByRole("button", { name: /runs on this computer/ });
  await new Promise(resolve => setTimeout(resolve, 900));
  expect(screen.queryByText(/^Downloading|^It’s complete|^Want to chat/)).not.toBeInTheDocument();
}, 20000);

it("knows a finished download from a partial one", async () => {
  const home = "https://huggingface.co/mlc-ai/m/resolve/main/";
  const list = { records: [{ dataPath: "a.bin" }, { dataPath: "b.bin" }] };
  let files = ["tensor-cache.json", "a.bin"].map(name => ({ url: home + name }));
  vi.stubGlobal("caches", { has: async () => true, open: async () => ({ keys: async () => files, match: async (url: string) => url === `${home}tensor-cache.json` ? { json: async () => list } : undefined }) });
  expect(await engines.isSaved(offer)).toBe(false);
  files = [...files, { url: `${home}b.bin` }];
  expect(await engines.isSaved(offer)).toBe(true);
});

it("offers once, answers hosted while it downloads, then switches by itself and says so", async () => {
  let finish = () => {};
  vi.mocked(engines.openLocal).mockImplementationOnce(() => new Promise(resolve => { finish = () => resolve({ ask: reply, close: vi.fn() }); }));
  const shown = vi.fn();
  class Note { static permission = "default"; static requestPermission = vi.fn(async () => Note.permission = "granted"); onclick = null; close() {} constructor(title: string) { shown(title); } }
  vi.stubGlobal("Notification", Note);
  open();
  await offered();
  expect(Note.requestPermission).not.toHaveBeenCalled();
  expect(screen.queryByRole("button", { name: /Change$/ })).not.toBeInTheDocument();
  flip();
  expect(Note.requestPermission).toHaveBeenCalledTimes(1);
  expect(await screen.findByText("Downloading, about 700 MB. We will let you know when it is complete.", {}, { timeout: 6000 })).toBeInTheDocument();
  fetcher.mockClear();
  say("While waiting");
  await screen.findByText("Hosted answer.", {}, { timeout: 6000 });
  await settled();
  // What the chat says about itself never goes to an AI.
  expect(String(fetcher.mock.calls[0][1].body)).not.toMatch(/Want to chat|Downloading/);
  vi.spyOn(document, "hidden", "get").mockReturnValue(true);
  finish();
  await screen.findByText(/on your computer now/, {}, { timeout: 6000 });
  expect(shown).toHaveBeenCalledTimes(1);
  say("Now private");
  await screen.findByText("Local answer.", {}, { timeout: 6000 });
  expect(fetcher).toHaveBeenCalledTimes(1);
  // Asked and answered, so a later visit isn't asked again.
  cleanup(); forgetConversation(); resetMind();
  open();
  say("Who is Isaac?");
  await screen.findByRole("button", { name: /runs in the cloud/ }, { timeout: 6000 });
  expect(screen.queryByText(/^Want to chat/)).not.toBeInTheDocument();
}, 40000);

it("takes the offer away when something else is asked, and leaves the button", async () => {
  open();
  await offered();
  say("Where does Isaac live?");
  await waitFor(() => expect(screen.queryByText(/^Want to chat/)).not.toBeInTheDocument());
  await screen.findByRole("button", { name: /runs in the cloud/ }, { timeout: 6000 });
  expect(engines.openLocal).not.toHaveBeenCalled();
}, 15000);

it("answers about the jobs the résumé leaves out", () => {
  for (const [question, expected] of [["When did he write for Student Life?", /2023 to 2025/], ["Was Isaac a teaching assistant?", /150-person/], ["Has he worked on a political campaign?", /DCCC/]] as const) {
    const plan = planLocal([{ role: "user", content: question }]);
    expect("reply" in plan && plan.reply.message).toMatch(expected);
  }
});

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
  await offered();
  flip();
  await waitFor(() => expect(engines.openLocal).toHaveBeenCalled());
  fireEvent.click(screen.getByRole("button", { name: "Ask out loud" }));
  finish();
  await new Promise(resolve => setTimeout(resolve, 50));
  // The mic starts only once it is allowed, and that must not let the switch through.
  act(() => begin());
  await new Promise(resolve => setTimeout(resolve, 50));
  expect(screen.queryByRole("button", { name: /runs on this computer/ })).not.toBeInTheDocument();
  expect(cancel).not.toHaveBeenCalled();
  heard("Hello");
  await screen.findByRole("button", { name: /runs on this computer/ });
  expect(screen.getByRole("textbox")).toHaveValue("Hello");
});

it("keeps a failed local message here when it is tried again from the cloud", async () => {
  reply.mockRejectedValueOnce(new Error("out of memory"));
  open();
  await goLocal();
  say("My secret question");
  await screen.findByText("Not delivered", {}, { timeout: 6000 });
  await settled();
  await change();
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
  await change();
  expect(await screen.findByText("Not delivered", {}, { timeout: 6000 })).toBeInTheDocument();
  expect(fetcher).not.toHaveBeenCalled();
}, 12000);

it("still shows the answers to touch, without asking anyone", async () => {
  open();
  await goLocal();
  say("How did Ohio score?");
  // The first answer brings its own timeline, so look for the one this question asked for.
  await waitFor(() => expect(screen.getAllByRole("slider").map(slider => slider.getAttribute("aria-valuetext")).join()).toContain("Ohio"), { timeout: 6000 });
  expect(fetcher).not.toHaveBeenCalled();
  expect(reply).not.toHaveBeenCalled();
}, 12000);
