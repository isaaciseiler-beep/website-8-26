import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createRadioSound } from "@/lib/radioSound";

const player = vi.hoisted(() => ({ load: vi.fn(async () => {}), play: vi.fn(async () => {}), pause: vi.fn(), reset: vi.fn(async () => {}), setVolumeLevel: vi.fn(), setCredentialsProvider: vi.fn(), setEventSender: vi.fn() }));
vi.mock("@tidal-music/player", () => player);

const node = () => { const self = { connect: (next: unknown) => next, start: vi.fn(), frequency: { value: 0 }, Q: { value: 0 }, gain: { value: 0, setTargetAtTime: vi.fn() } }; return self; };
class FakeAudio {
  sampleRate = 10; currentTime = 0; destination = {};
  createBuffer() { return { getChannelData: () => new Float32Array(20) }; }
  createBufferSource = node; createBiquadFilter = node; createGain = node;
  resume = vi.fn(async () => {}); close = vi.fn(async () => {});
}
const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });

describe("radio sound", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal("AudioContext", FakeAudio);
    vi.stubGlobal("fetch", vi.fn(async (url: string) => {
      const station = url.split("station=")[1];
      if (!station) return reply({ token: "t", clientId: "c", expires: Date.now() + 9e6 });
      return station === "2" ? reply({}, 404) : reply({ trackId: `50${station}`, url: "https://tidal.com/album/77" });
    }));
  });
  afterEach(() => vi.unstubAllGlobals());

  it("asks TIDAL for nothing until sound is on", async () => {
    const radio = createRadioSound(vi.fn());
    await radio.play(0);
    expect(fetch).not.toHaveBeenCalled();
  });
  it("plays the tuned station and fades it on the player's 0 to 1 scale", async () => {
    const onTrack = vi.fn();
    const radio = createRadioSound(onTrack);
    radio.toggle(); radio.tune(1);
    await radio.play(1);
    expect(player.load).toHaveBeenCalledWith(expect.objectContaining({ productId: "501" }));
    expect(onTrack).toHaveBeenCalledWith(1, expect.objectContaining({ trackId: "501" }));
    radio.tune(1.2);
    for (const [level] of player.setVolumeLevel.mock.calls) { expect(level).toBeGreaterThan(0); expect(level).toBeLessThanOrEqual(1); }
    expect(player.setVolumeLevel.mock.lastCall![0]).toBeLessThan(1);
    radio.toggle();
    expect(player.pause).toHaveBeenCalled();
  });
  it("only plays the last station when the dial moves on quickly", async () => {
    const radio = createRadioSound(vi.fn());
    radio.toggle(); radio.tune(0);
    const first = radio.play(0);
    radio.tune(3);
    await Promise.all([first, radio.play(3)]);
    expect(player.load.mock.calls.map(call => (call as unknown as [{ productId: string }])[0].productId)).toEqual(["503"]);
  });
  it("stays quiet on an album TIDAL does not have", async () => {
    const onTrack = vi.fn();
    const radio = createRadioSound(onTrack);
    radio.toggle(); radio.tune(2);
    await radio.play(2);
    expect(player.play).not.toHaveBeenCalled();
    expect(onTrack).not.toHaveBeenCalled();
  });
});
