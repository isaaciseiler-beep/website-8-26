import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createRecordSound, type SoundState } from "@/lib/recordSound";

const player = vi.hoisted(() => ({ load: vi.fn(async () => {}), play: vi.fn(async () => {}), pause: vi.fn(), reset: vi.fn(async () => {}), setCredentialsProvider: vi.fn(), setEventSender: vi.fn(), events: new EventTarget() }));
vi.mock("@tidal-music/player", () => player);
const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
const settle = () => new Promise(resolve => setTimeout(resolve, 20));
const loaded = () => player.load.mock.calls.map(call => (call as unknown as [{ productId: string }])[0].productId);

describe("record previews", () => {
  let state: SoundState;
  const create = async () => { const sound = createRecordSound(next => { state = next; }); await sound.prepare(); return sound; };
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal("fetch", vi.fn(async (url: string) => {
      const record = url.split("record=")[1];
      if (!record) return reply({ token: "t", clientId: "c", expires: Date.now() + 9e6 });
      return record === "2" ? reply({}, 404) : reply({ trackId: `50${record}`, url: "https://tidal.com/album/77" });
    }));
  });
  afterEach(() => vi.unstubAllGlobals());

  it("offers nothing when TIDAL isn't set up", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => reply({}, 503)));
    state = { ready: false, record: 0, status: "idle" };
    const sound = await create();
    sound.land(1); await settle();
    expect(state.ready).toBe(false);
    expect(player.load).not.toHaveBeenCalled();
  });
  it("plays the record someone lands on, and frees the button when it ends", async () => {
    const sound = await create();
    sound.land(1); await settle();
    expect(state).toMatchObject({ record: 1, status: "playing", url: "https://tidal.com/album/77" });
    player.events.dispatchEvent(new Event("ended"));
    expect(state.status).toBe("idle");
  });
  it("only plays the last record when the stack moves on quickly", async () => {
    const sound = await create();
    sound.land(0); sound.leave(1); sound.land(3); await settle();
    expect(loaded()).toEqual(["503"]);
  });
  it("stays quiet after a pause until someone presses play", async () => {
    const sound = await create();
    sound.land(1); await settle();
    sound.toggle(1);
    expect(state.status).toBe("idle");
    sound.land(3); await settle();
    expect(loaded()).toEqual(["501"]);
    sound.toggle(3); await settle();
    expect(state).toMatchObject({ record: 3, status: "playing" });
  });
  it("says so when TIDAL has no preview", async () => {
    const sound = await create();
    sound.land(2); await settle();
    expect(state.status).toBe("missing");
    expect(player.play).not.toHaveBeenCalled();
  });
});
