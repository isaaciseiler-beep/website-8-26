import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, expect, it, vi } from "vitest";

afterEach(() => { vi.unstubAllGlobals(); vi.resetModules(); });

it("fills six cards, signs in on the sixth digit, and never sends one code twice", async () => {
  const codes: string[] = [];
  vi.stubGlobal("fetch", vi.fn(async (_url: string, init?: RequestInit) => {
    if (init?.method === "POST") codes.push(JSON.parse(String(init.body)).code);
    return new Response(JSON.stringify({ state: init?.method === "POST" ? "wrong" : "code" }), { status: 401 });
  }));
  const { default: AdminPage } = await import("@/pages/AdminPage");
  const { container } = render(<MemoryRouter><AdminPage /></MemoryRouter>);
  const field = await screen.findByLabelText("Six-digit code from Google Authenticator");
  // The way home, and no menu.
  expect(screen.getByRole("link", { name: "IIS home" })).toHaveAttribute("href", "/");
  expect(screen.queryByRole("button", { name: "Toggle menu" })).toBeNull();
  expect(screen.queryByRole("navigation")).toBeNull();
  const cards = () => [...container.querySelectorAll(".admin-code span")].map(card => card.textContent);
  const type = (value: string) => fireEvent.change(field, { target: { value } });

  type("12345");
  expect(cards()).toEqual(["1", "2", "3", "4", "5", ""]);
  type("1234");
  expect(cards()).toEqual(["1", "2", "3", "4", "", ""]);
  expect(codes).toEqual([]);
  // As an app copies it, with a space.
  type("123 456");
  await screen.findByText("That code didn’t work. Try the next one.");
  await waitFor(() => expect(cards().join("")).toBe(""));
  type("123456");
  await screen.findByText("You’ve used that code. Wait for the next one.");
  expect(codes).toEqual(["123456"]);
  type("654321");
  await waitFor(() => expect(codes).toEqual(["123456", "654321"]));
});
