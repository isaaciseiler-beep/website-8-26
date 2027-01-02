/** The small things that make the chat feel like texting: how a reply is broken up, and when it reacts. */

export const TAPBACKS = ["heart", "like", "haha", "wow"] as const;
export type Tapback = typeof TAPBACKS[number];

/** The site uses curly quotes, and models don't. A command someone will copy keeps its straight ones. */
export const curly = (text: string) => /`|https?:|\s--?[a-z]|[{}]/.test(text) ? text : text
  .replace(/(^|[\s(\[“—-])"/g, "$1“").replace(/(?<!\d)"/g, "”")
  .replace(/(^|[\s(\[“—-])'(?=\d0s|(?:til|em|cause|tis|twas)\b)/gi, "$1’").replace(/(^|[\s(\[“—-])'(?=\S)/g, "$1‘").replace(/(?<!\d)'|(?<=\d)'(?=[a-z])/g, "’");

const PARTS = 2;
/** A long answer is allowed a third. */
const LONG = 420;
/** Shorter than this, a sentence travels with its neighbor. */
const TOO_SHORT = 26;
const ONE_TEXT = 72;

/** A longer reply arrives as two texts, always broken between sentences. */
export function splitReply(answer: string): string[] {
  const text = answer.trim();
  if (text.length <= ONE_TEXT) return [text];
  const sentences: string[] = [];
  for (const piece of text.split(/(?<=[.!?…]["”’)]?)\s+(?=[A-Z“"'‘(])/)) {
    const last = sentences[sentences.length - 1];
    // "U.S. House" and "Rep. Scholten" are not the end of anything.
    if (last !== undefined && (last.length < TOO_SHORT || /(?:\b[A-Z]|\b(?:Mr|Ms|Mx|Dr|Rep|Sen|Gov|St|vs))\.$/.test(last))) sentences[sentences.length - 1] = `${last} ${piece}`;
    else sentences.push(piece);
  }
  if (sentences.length > 1 && sentences[sentences.length - 1].length < TOO_SHORT) sentences.push(`${sentences.splice(-2).join(" ")}`);
  // Too many: join the shortest pair until they fit.
  while (sentences.length > (text.length > LONG ? PARTS + 1 : PARTS)) {
    let at = 0;
    for (let i = 1; i < sentences.length - 1; i++) if (sentences[i].length + sentences[i + 1].length < sentences[at].length + sentences[at + 1].length) at = i;
    sentences.splice(at, 2, `${sentences[at]} ${sentences[at + 1]}`);
  }
  return sentences;
}

/** Only for things people really react to. Anything else gets nothing, so a reaction still means something. */
const REACTIONS: Array<[RegExp, Tapback | null]> = [
  [/\bcongrat|\bmazel tov\b/, "heart"],
  [/\b(?:not|don't|doesn't|didn't|isn't|never|hate)\b/, null],
  [/^\W*(?:thanks|thank you|thx|ty|cheers)\b/, "heart"],
  [/\b(?:love|adore) (?:this|that|it|your|the|isaac's|his|their)\b|\b(?:beautiful|gorgeous|great|amazing|nice|cool) (?:site|website|design|photos?|work)\b/, "heart"],
  [/\b(?:lol|lmao|haha\w*|hehe)\b|\b(?:tell|know|got|hear)\b.*\bjokes?\b|\bare you (?:real|human|a robot|isaac)\b|[😂🤣]/u, "haha"],
  [/^\W*(?:nice|cool|awesome|neat|great|perfect|sweet|sounds good|got it|ok(?:ay)?)\W*$/, "like"],
  [/\b(?:hire|work with|collaborate with) (?:isaac|him|them)\b/, "like"],
  [/^\W*(?:wow|whoa|omg|no way|really)\b/, "wow"],
];
export const tapbackFor = (message: string): Tapback | undefined => {
  const text = message.toLowerCase().replace(/[’]/g, "'");
  return REACTIONS.find(([pattern]) => pattern.test(text))?.[1] ?? undefined;
};
export const asTapback = (value: unknown) => TAPBACKS.find(name => name === value);
