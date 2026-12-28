import { aiIndexStates } from '@/lib/aiStateGovIndex';

export interface Dot { x: number; y: number; r: number; alpha?: number; open?: number }
export interface Figure { note: string; rest: Dot[]; active: Dot[]; tick?: number }

export const FIGURE_WIDTH = 240;
export const FIGURE_HEIGHT = 180;
const CX = FIGURE_WIDTH / 2;
const CY = FIGURE_HEIGHT / 2;

const grid = (columns: number, rows: number, gap: number, r: number): Dot[] =>
  Array.from({ length: columns * rows }, (_, index) => ({
    x: CX + (index % columns - (columns - 1) / 2) * gap,
    y: CY + (Math.floor(index / columns) - (rows - 1) / 2) * gap,
    r,
  }));

/** Give each resting dot the nearest free seat, so paths stay short and calm. */
const seat = (rest: Dot[], seats: Dot[]): Dot[] => {
  const free = [...seats];
  return rest.map(dot => {
    let best = 0;
    free.forEach((candidate, index) => {
      if (Math.hypot(candidate.x - dot.x, candidate.y - dot.y) < Math.hypot(free[best].x - dot.x, free[best].y - dot.y)) best = index;
    });
    return free.splice(best, 1)[0];
  });
};

// 20 educators and Isaac: from a lecture, with him out front, into one circle.
const lecture: Dot[] = [
  { x: CX, y: CY - 62, r: 4.5 },
  ...grid(5, 4, 26, 4.5).map(dot => ({ ...dot, y: dot.y + 16 })),
];
const byAngle = lecture.map((dot, index) => ({ index, angle: Math.atan2(dot.y - CY, dot.x - CX) })).sort((a, b) => a.angle - b.angle);
// Turn the ring so that he only steps back a little from where he stood.
const front = byAngle.findIndex(({ index }) => index === 0);
const circle: Dot[] = [];
byAngle.forEach(({ index }, place) => {
  const angle = -Math.PI / 2 + (place - front) / lecture.length * Math.PI * 2;
  circle[index] = { x: CX + Math.cos(angle) * 68, y: CY + Math.sin(angle) * 68, r: 4.5 };
});

// Every state in the index, and D.C.: from the map to its own score.
const MAP: Record<string, [column: number, row: number]> = {
  Alaska: [0, 0], Maine: [10, 0], Vermont: [9, 1], 'New Hampshire': [10, 1],
  Washington: [0, 2], Idaho: [1, 2], Montana: [2, 2], 'North Dakota': [3, 2], Minnesota: [4, 2], Illinois: [5, 2], Wisconsin: [6, 2], Michigan: [7, 2], 'New York': [8, 2], 'Rhode Island': [9, 2], Massachusetts: [10, 2],
  Oregon: [0, 3], Nevada: [1, 3], Wyoming: [2, 3], 'South Dakota': [3, 3], Iowa: [4, 3], Indiana: [5, 3], Ohio: [6, 3], Pennsylvania: [7, 3], 'New Jersey': [8, 3], Connecticut: [9, 3],
  California: [0, 4], Utah: [1, 4], Colorado: [2, 4], Nebraska: [3, 4], Missouri: [4, 4], Kentucky: [5, 4], 'West Virginia': [6, 4], Virginia: [7, 4], Maryland: [8, 4], Delaware: [9, 4],
  Arizona: [1, 5], 'New Mexico': [2, 5], Kansas: [3, 5], Arkansas: [4, 5], Tennessee: [5, 5], 'North Carolina': [6, 5], 'South Carolina': [7, 5], 'District of Columbia': [8, 5],
  Oklahoma: [3, 6], Louisiana: [4, 6], Mississippi: [5, 6], Alabama: [6, 6], Georgia: [7, 6],
  Hawaii: [0, 7], Texas: [3, 7], Florida: [8, 7],
};
const states = aiIndexStates.filter(({ state }) => MAP[state]);
const map = states.map(({ state }): Dot => ({ x: CX + (MAP[state][0] - 5) * 17, y: CY + (MAP[state][1] - 3.5) * 17, r: 4 }));
const scoreX = (score: number) => 14 + score / 100 * (FIGURE_WIDTH - 28);
const columns = new Map<number, number>();
const scores: Dot[] = [];
states.map((entry, index) => ({ index, score: entry.compositeScore })).sort((a, b) => a.score - b.score).forEach(({ index, score }) => {
  const column = Math.round((scoreX(score) - 14) / 11);
  const height = columns.get(column) ?? 0;
  columns.set(column, height + 1);
  scores[index] = { x: 14 + column * 11, y: FIGURE_HEIGHT - 26 - height * 11, r: 4 };
});
const below = states.filter(entry => entry.compositeScore < 50).length;

// 17 interviews: a row of people becomes a question.
const people: Dot[] = Array.from({ length: 17 }, (_, index) => ({ x: CX + (index - 8) * 13, y: CY, r: 4.5 }));
const question: Dot[] = [
  ...Array.from({ length: 12 }, (_, index): Dot => {
    const angle = Math.PI * (1.08 + index / 11 * 1.42);
    return { x: CX + Math.cos(angle) * 33, y: CY - 38 + Math.sin(angle) * 33, r: 4.5 };
  }),
  { x: CX, y: CY + 9, r: 4.5 }, { x: CX, y: CY + 22, r: 4.5 }, { x: CX, y: CY + 35, r: 4.5 }, { x: CX, y: CY + 35, r: 4.5 },
  { x: CX, y: CY + 62, r: 6 },
];

// An 80% open rate: 20 of these 25 open.
const letters = grid(5, 5, 26, 4.5);
const sealed = new Set([3, 6, 14, 17, 20]);
const opened = letters.map((dot, index): Dot => sealed.has(index) ? dot : { ...dot, r: 9, open: 1 });

// 100 chats, in a chat bubble.
const chats = grid(10, 10, 14, 3.6);
const bubble: Dot[] = [];
for (let row = 0; row < 8; row++) for (let column = 0; column < 12; column++) {
  if ((row === 0 || row === 7) && (column === 0 || column === 11)) continue;
  bubble.push({ x: CX + (column - 5.5) * 14, y: CY + (row - 5) * 14, r: 3.6 });
}
[[2, 8], [3, 8], [4, 8], [5, 8], [2, 9], [3, 9], [4, 9], [2, 10]].forEach(([column, row]) => bubble.push({ x: CX + (column - 5.5) * 14, y: CY + (row - 5) * 14, r: 3.6 }));

// 435 House seats, and the one office that started from nothing.
const seats: Dot[] = [];
const radii = Array.from({ length: 10 }, (_, index) => 38 + index * 7.6);
const total = radii.reduce((sum, radius) => sum + radius, 0);
let placed = 0;
radii.forEach((radius, row) => {
  const count = row === radii.length - 1 ? 435 - placed : Math.round(435 * radius / total);
  placed += count;
  for (let index = 0; index < count; index++) {
    const angle = Math.PI * (1 + index / (count - 1));
    seats.push({ x: CX + Math.cos(angle) * radius, y: CY + 58 + Math.sin(angle) * radius, r: 2.3, alpha: 0.26 });
  }
});
const ours = 214;
seats[ours] = { ...seats[ours], r: 3.2, alpha: 1 };
const office = seats.map((dot, index): Dot => index === ours ? { x: CX, y: CY + 48, r: 11, alpha: 1 } : { ...dot, r: 1.1, alpha: 0.26 });

export const figures: Record<string, Figure> = {
  'fulbright-focus-group-sponsored-by-openai': { note: '20 educators and me, out of rows and into a circle', rest: lecture, active: circle },
  'artificial-intelligence-in-state-government-index': { note: `${below} of ${states.length} scored below 50`, rest: map, active: scores, tick: scoreX(50) },
  'senior-thesis-local-journalism': { note: '17 interviews about what AI does to a newsroom', rest: people, active: seat(people, question) },
  'boehringer-cares-foundation-rebrand-strategy-shift': { note: '8 in 10 people opened the newsletter', rest: letters, active: opened },
  'openai-product-testing-and-feedback': { note: '100 real chats from college students', rest: chats, active: seat(chats, bubble) },
  'congressional-office-setup-100-day-report': { note: '435 House offices. Ours started empty.', rest: seats, active: office },
};
