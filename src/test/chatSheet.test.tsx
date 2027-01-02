import { act, cleanup, fireEvent, render, screen, waitFor, configure } from "@testing-library/react";
import { Link, MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import AskBox, { forgetConversation } from "@/components/AskBox";
import { WORK_SETS } from "@/lib/suggestions";
import { READY } from "@/lib/aboutTalk";
import { spring } from "@/lib/spring";

// An answer comes about a second after its question.
configure({ asyncUtilTimeout: 4000 });

const wide = window.innerWidth;
const size = (width: number) => { window.innerWidth = width; };
const [first] = WORK_SETS[0].ready;
const sheet = () => document.querySelector(".ask-sheet")!;
const page = () => <MemoryRouter><main>The page</main><AskBox suggestions={WORK_SETS} /></MemoryRouter>;

afterEach(() => { cleanup(); forgetConversation(); size(wide); vi.unstubAllGlobals(); vi.restoreAllMocks(); window.history.replaceState(null, ""); });

describe("the chat on a phone", () => {
  beforeEach(() => size(390));

  it("covers the page as a step in the history, and closes with an X or Back", async () => {
    render(page());
    expect(sheet()).toHaveAttribute("inert");
    fireEvent.click(screen.getAllByRole("button", { name: first.ask })[0]);
    expect(sheet()).not.toHaveAttribute("inert");
    expect(document.querySelector("main")).toHaveAttribute("inert");
    expect(window.history.state?.chat).toBe(true);
    const back = vi.spyOn(window.history, "back").mockImplementation(() => { window.history.replaceState(null, ""); window.dispatchEvent(new PopStateEvent("popstate")); });
    fireEvent.click(screen.getByRole("button", { name: "Close the chat" }));
    expect(sheet()).toHaveAttribute("inert");
    expect(document.querySelector("main")).not.toHaveAttribute("inert");
    expect(back).toHaveBeenCalledTimes(1);
    // The box brings it back, and this time the browser's own Back closes it.
    fireEvent.focus(screen.getByRole("textbox"));
    expect(sheet()).not.toHaveAttribute("inert");
    act(() => { window.history.replaceState(null, ""); window.dispatchEvent(new PopStateEvent("popstate")); });
    expect(sheet()).toHaveAttribute("inert");
    expect(back).toHaveBeenCalledTimes(1);
  });

  it("opens from the empty box with all three questions, and closes without having asked one", () => {
    vi.spyOn(window.history, "back").mockImplementation(() => { window.history.replaceState(null, ""); window.dispatchEvent(new PopStateEvent("popstate")); });
    render(page());
    fireEvent.focus(screen.getByRole("textbox"));
    expect(sheet()).not.toHaveAttribute("inert");
    expect([...document.querySelectorAll(".ask-starters button")].map(button => button.textContent)).toEqual(WORK_SETS[0].ready.map(({ ask }) => ask));
    fireEvent.keyDown(document, { key: "Escape" });
    expect(sheet()).toHaveAttribute("inert");
    expect(screen.queryByRole("log")).toBeNull();
  });
});

it("has no X beside a page, and clicking the box brings a closed conversation back even if it kept the focus", async () => {
  render(page());
  expect(screen.queryByRole("button", { name: "Close the chat" })).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: first.ask }));
  const thread = () => document.querySelector(".ask-thread")!;
  fireEvent.keyDown(document, { key: "Escape" });
  await waitFor(() => expect(thread()).toHaveAttribute("data-folded"));
  fireEvent.click(screen.getByRole("textbox"));
  expect(thread()).not.toHaveAttribute("data-folded");
});

it("keeps the conversation when a link in it opens another page", async () => {
  render(<MemoryRouter><Link to="/next">Next</Link><Routes><Route path="/" element={<AskBox key="a" suggestions={WORK_SETS} />} /><Route path="/next" element={<AskBox key="b" />} /></Routes></MemoryRouter>);
  fireEvent.click(screen.getByRole("button", { name: first.ask }));
  await screen.findByText(first.text);
  fireEvent.click(screen.getByRole("link", { name: "Next" }));
  expect(screen.getByText(first.text)).toBeInTheDocument();
});

it("gives only the address when notes can't be sent", async () => {
  vi.stubGlobal("fetch", vi.fn(async (url: string) => new Response(JSON.stringify(url === "/api/contact" ? { ready: false } : { message: "Isaac is open to it. I can pass on a note right here.", contact: "offer" }))));
  const contact = READY.find(({ id }) => id === "contact")!;
  render(<MemoryRouter><AskBox talk={{ opening: READY[0], ready: [contact] }} /></MemoryRouter>);
  fireEvent.click(screen.getByRole("button", { name: contact.ask }));
  await screen.findByRole("link", { name: "Use your own email" });
  expect(screen.getByRole("log")).not.toHaveTextContent(/note/i);
  fireEvent.change(screen.getByRole("textbox"), { target: { value: "Is Isaac hiring?" } });
  fireEvent.submit(screen.getByRole("textbox").closest("form")!);
  await screen.findByText("Isaac is open to it.", {}, { timeout: 5000 });
  await waitFor(() => expect(screen.getByRole("log")).toHaveAttribute("aria-busy", "false"), { timeout: 5000 });
  expect(screen.getByRole("log")).not.toHaveTextContent(/note/i);
}, 12000);

it("springs to rest at any frame rate, and only passes its place when told to give", () => {
  const run = (rate: number, give: number) => { let now = { at: 100, speed: 0 }, least = 100; for (let frame = 0; frame < rate; frame++) { now = spring(now, 1 / rate, 14, give); least = Math.min(least, now.at); } return { ...now, least }; };
  expect(run(60, 1).at).toBeCloseTo(run(120, 1).at, 6);
  expect(run(60, .8).at).toBeCloseTo(run(120, .8).at, 6);
  expect(run(60, 1).least).toBeGreaterThanOrEqual(0);
  expect(run(60, .8).least).toBeLessThan(0);
  expect(run(60, .8).least).toBeGreaterThan(-3);
});

it("offers one more question after an answer, and none once it is tapped until that is answered too", async () => {
  const { container } = render(page());
  const after = () => container.querySelectorAll(".ask-after button");
  fireEvent.click(screen.getAllByRole("button", { name: first.ask })[0]);
  expect(after()).toHaveLength(0);
  await waitFor(() => expect(after()).toHaveLength(1));
  const ask = after()[0].textContent!;
  fireEvent.click(after()[0]);
  expect(after()).toHaveLength(0);
  await waitFor(() => expect(after()).toHaveLength(1));
  expect(after()[0].textContent).not.toBe(ask);
  expect([...container.querySelectorAll(".ask-bubble")].map(bubble => bubble.textContent)).toEqual([first.ask, ask]);
  // The same project is linked once.
  expect(container.querySelectorAll(".ask-card")).toHaveLength(1);
});

it("answers both of two written questions asked in a row", async () => {
  const { container } = render(page());
  const [one, two] = WORK_SETS[0].ready;
  for (const { ask } of [one, two]) {
    fireEvent.change(screen.getByRole("textbox"), { target: { value: ask } });
    fireEvent.submit(screen.getByRole("textbox").closest("form")!);
  }
  await screen.findByText(two.text);
  expect([...container.querySelectorAll(".ask-bubble, .ask-words")].map(line => line.textContent)).toEqual([one.ask, one.text, two.ask, two.text]);
});

it("shows the typing dots before a written answer, after Read", async () => {
  const { container } = render(page());
  fireEvent.click(screen.getAllByRole("button", { name: first.ask })[0]);
  const dots = await screen.findByRole("img", { name: "Writing a reply" });
  expect(dots).toBeInTheDocument();
  expect(container.querySelector("[data-state]")).toHaveAttribute("data-state", "read");
  expect(screen.queryByText(first.text)).toBeNull();
  await screen.findByText(first.text);
  expect(screen.queryByRole("img", { name: "Writing a reply" })).toBeNull();
});

describe("with a phone's keyboard", () => {
  let scrolled = 0;
  beforeEach(() => {
    size(390);
    vi.stubGlobal("visualViewport", Object.assign(new EventTarget(), { height: 800, offsetTop: 0, scale: 1 }));
    scrolled = 300;
    vi.spyOn(window, "scrollY", "get").mockImplementation(() => scrolled);
    vi.spyOn(window, "scrollTo").mockImplementation(((to: ScrollToOptions) => { scrolled = to.top!; }) as typeof window.scrollTo);
  });

  it("keeps the page's place when the browser scrolls it to show the box, and lets go when a finger scrolls", () => {
    render(<div className="home-pane-inner">{page()}</div>);
    const field = screen.getByRole("textbox");
    act(() => field.focus());
    scrolled = 780;
    fireEvent.scroll(window);
    expect(scrolled).toBe(300);
    act(() => field.blur());
    scrolled = 780;
    fireEvent.scroll(window);
    expect(scrolled).toBe(300);
    fireEvent.touchStart(document.body, { touches: [{ clientX: 9, clientY: 9 }] });
    scrolled = 420;
    fireEvent.scroll(window);
    expect(scrolled).toBe(420);
  });
});
