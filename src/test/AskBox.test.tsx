import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { MemoryRouter } from "react-router-dom";
import AskBox from "@/components/AskBox";

afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

const ask = (text: string) => {
  render(<MemoryRouter><AskBox /></MemoryRouter>);
  const input = screen.getByRole("textbox", { name: "Ask about Isaac’s work" });
  fireEvent.change(input, { target: { value: text } });
  fireEvent.submit(input.closest("form")!);
};

it("shows a plain written answer with one internal link", async () => {
  const fetcher = vi.fn().mockResolvedValue(new Response(JSON.stringify({
    message: "Isaac leads marketing at Summation.",
    sources: [{ id: "x", title: "Out", source: "", url: "https://example.com" }, { id: "bio", title: "About", source: "", url: "/about" }],
  })));
  vi.stubGlobal("fetch", fetcher);
  ask("  What does Isaac do?  ");
  expect(await screen.findByText("Isaac leads marketing at Summation.", {}, { timeout: 3000 })).toBeInTheDocument();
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

it("shows the focus line for the keyboard but not for a click", () => {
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

it("asks a starting question in one tap and brings the questions back when the field is emptied", async () => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify({ message: "He leads marketing at Summation." }))));
  render(<MemoryRouter><AskBox questions={["What is Isaac working on now?"]} /></MemoryRouter>);
  const input = screen.getByRole("textbox");
  fireEvent.click(screen.getByRole("button", { name: "What is Isaac working on now?" }));
  expect(input).toHaveValue("What is Isaac working on now?");
  expect(await screen.findByText("He leads marketing at Summation.", {}, { timeout: 3000 })).toBeInTheDocument();
  const starter = screen.getByRole("button", { name: "What is Isaac working on now?" });
  expect(starter.closest("[inert]")).not.toBeNull();
  fireEvent.change(input, { target: { value: "" } });
  expect(screen.queryByText("He leads marketing at Summation.")).not.toBeInTheDocument();
  expect(starter.closest("[inert]")).toBeNull();
});
