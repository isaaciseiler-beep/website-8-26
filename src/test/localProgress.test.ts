import { expect, it, vi } from "vitest";
import { type Arriving, countedAdd, makeProgress } from "@/lib/localProgress";

const bytes = (...sizes: number[]) => new Response(new ReadableStream({ start(controller) { sizes.forEach(size => controller.enqueue(new Uint8Array(size))); controller.close(); } }), { headers: { "x-kept": "yes" } });

it("moves by what has arrived, never backwards, and never counts a file twice", () => {
  const seen: number[] = [];
  const progress = makeProgress(1000, done => seen.push(done));
  progress.reported(0);
  progress.arrived(100);
  progress.arrived(250);
  // The file is whole: it leaves one count before it joins the other.
  progress.arrived(0);
  progress.reported(.25);
  expect(seen.at(-1)).toBeCloseTo(.225);
  progress.arrived(100);
  expect(seen.at(-1)).toBeCloseTo(.315);
  progress.arrived(0);
  progress.reported(1);
  expect(seen.at(-1)).toBeCloseTo(.9);
  // Then it is loaded, counted from the start again.
  progress.reported(.1);
  progress.reported(1);
  expect(seen.at(-1)).toBe(1);
  expect(seen).toEqual([...seen].sort((a, b) => a - b));
});

it("saves each file whole, and lets go of weights but keeps the rest", async () => {
  const told: Arriving[] = [];
  const put = vi.fn(async (_request: RequestInfo | URL, response: Response) => { expect(response.headers.get("x-kept")).toBe("yes"); expect((await response.arrayBuffer()).byteLength).toBe(30); });
  const add = countedAdd(message => told.push(message), vi.fn(async () => bytes(10, 20)));
  await add.call({ put }, "https://models.test/params_shard_0.bin");
  expect(Math.max(...told.map(({ bytes: size }) => size))).toBeGreaterThan(0);
  expect(told.at(-1)?.bytes).toBe(0);
  await add.call({ put }, "https://models.test/tokenizer.json");
  expect(told.at(-1)?.bytes).toBe(30);
});

it("saves nothing when a file is missing or cut off", async () => {
  const told: Arriving[] = [];
  const put = vi.fn(async (_request: RequestInfo | URL, response: Response) => { await response.arrayBuffer(); });
  await expect(countedAdd(() => {}, async () => new Response("", { status: 404 })).call({ put }, "https://models.test/a.bin")).rejects.toThrow("404");
  expect(put).not.toHaveBeenCalled();
  const cut = () => new Response(new ReadableStream({ start(controller) { controller.enqueue(new Uint8Array(5)); }, pull(controller) { controller.error(new Error("connection lost")); } }));
  await expect(countedAdd(message => told.push(message), async () => cut()).call({ put }, "https://models.test/a.bin")).rejects.toThrow("connection lost");
  expect(told.at(-1)?.bytes).toBe(0);
});
