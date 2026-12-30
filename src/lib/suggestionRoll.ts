/** How many questions sit above the chat box. */
export const ROWS = 3;
/** One set turns into the next while its edge travels this far to either side of the reading line, in pixels. */
export const REACH = 120;
/** How far each row trails the one before it. */
const TRAIL = .2;
/** How closely the rows follow the scroll. There is no overshoot at any speed. */
const FOLLOW = 15;
/** Without a scroll for this long, a half-made change finishes by itself. */
const REST = 110;
/** A far jump waits until the set under it has stayed the same this long, so nothing in between flashes by. */
const LANDED = 90;

const clamp = (value: number) => Math.max(0, Math.min(1, value));

/** Where the page is among its parts: 1 is on the second set, 1.5 is halfway from the second to the third. `tops` are the tops of every part after the first. */
export function placeOf(tops: number[], view: number, left: number) {
  // The last parts can be too short to reach the middle, so the line runs down to meet them as the page ends.
  const line = view * (.5 + .5 * clamp(1 - left / (view * .5)));
  return tops.reduce((sum, top) => sum + clamp((line - top + REACH) / (2 * REACH)), 0);
}

export interface Roll {
  /** The set showing, and the one coming in. They are the same at rest. */
  from: number;
  to: number;
  /** How far along the change is, how fast it is going, and where the scroll wants it. */
  part: number;
  speed: number;
  goal: number;
  place: number;
  near: number;
  nearSince: number;
  scrolled: number;
}

export const startRoll = (place: number, now = 0): Roll => {
  const near = Math.round(place);
  return { from: near, to: near, part: 0, speed: 0, goal: 0, place, near, nearSince: now, scrolled: now };
};

/** Takes in a scroll. The change moves by as much as the page did, forward or back. */
export function scrollRoll(roll: Roll, place: number, now: number) {
  let before = roll.place;
  const moved = place - before;
  if (Math.round(place) !== roll.near) { roll.near = Math.round(place); roll.nearSince = now; }
  if (!moved) return;
  roll.place = place;
  roll.scrolled = now;
  if (roll.from === roll.to) {
    // A change that finished by itself is ahead of the page, which has to pass it before the next one starts.
    before = moved > 0 ? Math.max(before, roll.from) : Math.min(before, roll.from);
    const past = (place - before) * Math.sign(moved);
    // Only a neighbour can be scrolled in. Anything further is a jump.
    if (past < 1e-6 || Math.abs(place - roll.from) > 1 || Math.abs(before - roll.from) >= 1) return;
    roll.to = roll.from + Math.sign(moved);
    roll.part = roll.goal = 0;
  }
  if (Math.abs(roll.to - roll.from) !== 1) return;
  const end = (roll.to - before) * moved > 0 ? 1 : 0;
  const room = Math.abs((end ? roll.to : roll.from) - before);
  const share = room ? clamp(Math.abs(place - before) / room) : 1;
  roll.goal += (end - roll.goal) * share;
}

/** Moves the rows on by `time` seconds. False once everything is at rest. */
export function stepRoll(roll: Roll, now: number, time: number) {
  if (roll.from === roll.to) {
    if (roll.near === roll.from) return false;
    if (now - roll.nearSince < LANDED) return true;
    if (Math.abs(roll.place - roll.from) < 1 && now - roll.scrolled < REST) return true;
    roll.to = roll.near;
    roll.goal = 1;
    roll.part = roll.speed = 0;
  } else if (Math.abs(roll.to - roll.from) > 1) roll.goal = 1;
  else if (now - roll.scrolled > REST) roll.goal = Math.round(roll.goal);
  const gap = roll.part - roll.goal;
  const push = roll.speed + FOLLOW * gap;
  const fade = Math.exp(-FOLLOW * time);
  roll.part = clamp(roll.goal + (gap + push * time) * fade);
  roll.speed = (roll.speed - FOLLOW * push * time) * fade;
  if (Math.abs(roll.part - roll.goal) < .002 && Math.abs(roll.speed) < .02) {
    roll.part = roll.goal;
    roll.speed = 0;
    if (roll.goal === 1) roll.from = roll.to;
    if (roll.goal === 0 || roll.goal === 1) { roll.to = roll.from; roll.part = roll.goal = 0; }
  }
  return true;
}

/** How far one row has turned, from the earlier set to the later one. Going down the page the lowest row leads, and going back up it is the last to return. */
export function rowTurn(roll: Roll, row: number) {
  const whole = roll.from <= roll.to ? roll.part : 1 - roll.part;
  const part = clamp(whole * (1 + TRAIL * (ROWS - 1)) - (ROWS - 1 - row) * TRAIL);
  return part * part * (3 - 2 * part);
}
