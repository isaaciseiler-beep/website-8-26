/** Something on its way to rest: how far it still has to go, and how fast it is going. */
export interface Going { at: number; speed: number }

/**
 * Moves it on by `time` seconds, exactly, whatever the screen's refresh rate. `pull` is how quickly it comes to rest.
 * With `give` at 1 it never passes its place. A little under, and it settles into it.
 */
export function spring({ at, speed }: Going, time: number, pull: number, give = 1): Going {
  if (give >= 1) {
    const push = speed + pull * at;
    const fade = Math.exp(-pull * time);
    const next = (at + push * time) * fade;
    return { at: next, speed: push * fade - pull * next };
  }
  const beat = pull * Math.sqrt(1 - give * give);
  const push = (speed + give * pull * at) / beat;
  const fade = Math.exp(-give * pull * time);
  const cos = Math.cos(beat * time), sin = Math.sin(beat * time);
  const next = fade * (at * cos + push * sin);
  return { at: next, speed: fade * beat * (push * cos - at * sin) - give * pull * next };
}

/** A dropped frame slows the motion down for a moment. It never skips ahead. */
export const frameTime = (now: number, last: number) => Math.min(.034, Math.max(0, now - last) / 1000);
