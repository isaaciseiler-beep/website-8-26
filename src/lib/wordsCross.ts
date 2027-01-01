import { spring } from "@/lib/spring";

/** How words give way to the next ones: the chat suggestions and the site card's titles both move like this. */

/** How far a line has got from its old words, at 0, to its new ones, at 1. */
export interface Line { at: number; speed: number; due: number }

/** A part has to stay this long before its words come, so a fast scroll goes straight to where it lands. */
export const STAYS = 80;
/** Each line sets off this long after the one before. */
export const AFTER = 50;
const DRIFT = 7;
const BLUR = 2.5;
const PULL = 19;

const within = (share: number) => Math.max(0, Math.min(1, share));
/** The new words come up a little ahead of the old ones going, so together they hold the line's light, and no ghost is left behind. */
const coming = (at: number) => Math.sin(within(at) * Math.PI / 2);
const going = (at: number) => (1 - within(at)) ** 1.3;

/** Draws one side of a line. `way` is 1 when the page went down. With less motion the words only fade. */
export const paintWords = (words: HTMLElement, at: number, old: boolean, way: number, still: boolean) => {
  words.style.opacity = String(old ? going(at) : coming(at));
  if (still) return;
  words.style.transform = `translateY(${((old ? -at : 1 - at) * way * DRIFT).toFixed(2)}px)`;
  words.style.filter = `blur(${(Math.sin(within(at) * Math.PI) * BLUR).toFixed(2)}px)`;
};

/** Moves every line on by `time` toward `goal`, and says whether any still has a way to go. */
export const moveLines = (lines: Line[], goal: number, now: number, time: number) => {
  let moving = false;
  for (const line of lines) {
    if (now >= line.due) {
      const { at, speed } = spring({ at: line.at - goal, speed: line.speed }, time, PULL);
      line.at = goal + at;
      line.speed = speed;
    }
    if (now < line.due || Math.abs(line.at - goal) > .002) moving = true;
  }
  return moving;
};
