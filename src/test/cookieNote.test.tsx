import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

const sent: { method: string; body: Record<string, unknown> | undefined }[] = [];
const open = async (note: "ask" | "tell") => {
  vi.stubGlobal("fetch", vi.fn(async (_: string, { method, body }: { method: string; body?: string }) => {
    const asked = body && JSON.parse(body);
    sent.push({ method, body: asked });
    const settled = asked?.said === "yes" || note === "tell" && asked?.said === "seen";
    return { ok: true, json: async () => settled ? { note: null, on: true } : { note, on: note === "tell" } };
  }));
  const visits = await import("@/lib/visits");
  const { default: CookieNote } = await import("@/components/CookieNote");
  render(<MemoryRouter><CookieNote /></MemoryRouter>);
  act(() => visits.countPage("/"));
  await screen.findByRole("region", { name: "Cookies" });
  return visits;
};
beforeEach(() => { vi.resetModules(); localStorage.clear(); sent.length = 0; });
afterEach(() => vi.unstubAllGlobals());

it("asks, and counts nothing more until the answer is yes", async () => {
  const visits = await open("ask");
  visits.countQuestion("taiwan");
  await Promise.resolve();
  expect(sent).toHaveLength(1);
  fireEvent.click(screen.getByRole("button", { name: "Accept" }));
  await waitFor(() => expect(sent.at(-1)?.body).toMatchObject({ kind: "accept", name: "/", said: "yes" }));
  await waitFor(() => expect(screen.queryByRole("region", { name: "Cookies" })).toBeNull());
  visits.countQuestion("taiwan");
  await waitFor(() => expect(sent.at(-1)?.body).toMatchObject({ kind: "question", name: "taiwan" }));
});
it("remembers a no, and sends no taps after it", async () => {
  const visits = await open("ask");
  fireEvent.click(screen.getByRole("button", { name: "Decline" }));
  await waitFor(() => expect(sent.at(-1)?.method).toBe("DELETE"));
  visits.countQuestion("taiwan"); visits.countPage("/work");
  await waitFor(() => expect(sent.at(-1)?.body).toMatchObject({ kind: "page", name: "/work", said: "no" }));
  expect(sent.some(({ body }) => body?.kind === "question")).toBe(false);
  expect(JSON.parse(localStorage.getItem("cookies")!).said).toBe("no");
});
it("remembers nobody on Writing before the note, and leaves Isaac's own browser out", async () => {
  const visits = await open("ask");
  act(() => visits.countPage("/writing"));
  await waitFor(() => expect(sent.at(-1)?.body).toMatchObject({ name: "/writing", said: "no" }));
  act(() => visits.leaveMeOut());
  const before = sent.length;
  act(() => visits.countPage("/about"));
  await new Promise(resolve => setTimeout(resolve, 20));
  expect(sent).toHaveLength(before);
});
it("says so elsewhere, and can be opted out of, and leaves once it has been read", async () => {
  const visits = await open("tell");
  expect(screen.getByText(/By using this site, you accept/)).toBeTruthy();
  expect(screen.getByRole("button", { name: "Opt out" })).toBeTruthy();
  act(() => visits.dismissNote());
  act(() => visits.countPage("/work"));
  await waitFor(() => expect(sent.at(-1)?.body).toMatchObject({ name: "/work", said: "seen" }));
  await waitFor(() => expect(screen.queryByRole("region", { name: "Cookies" })).toBeNull());
});
