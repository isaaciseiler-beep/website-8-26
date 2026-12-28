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
  expect(await screen.findByText("Isaac leads marketing at Summation.")).toBeInTheDocument();
  expect(screen.getAllByRole("link").map(link => link.getAttribute("href"))).toEqual(["/about"]);
  expect(JSON.parse(fetcher.mock.calls[0][1].body).messages).toEqual([{ role: "user", content: "What does Isaac do?" }]);
});

it("ignores an empty question and explains a failed one", async () => {
  const fetcher = vi.fn().mockRejectedValue(new Error("offline"));
  vi.stubGlobal("fetch", fetcher);
  ask("   ");
  expect(fetcher).not.toHaveBeenCalled();
  cleanup();
  ask("Who is Isaac?");
  await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("Something went wrong"));
});
