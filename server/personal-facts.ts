/**
 * Things about Isaac the chat may share that no page says. This is the only place they live.
 * Add a line and the chat knows it at once, with the AI on or off. Everything here is public, including in the code,
 * so add only what Isaac has asked for.
 *
 *   { about: "Favorite food", asks: /\b(?:food|eat|restaurant)\b/, answer: "Isaac's favorite food is ..." },
 */
export interface PersonalFact {
  about: string;
  /** Words in a question that this answers, in lowercase. */
  asks: RegExp;
  answer: string;
}

export const PERSONAL_FACTS: PersonalFact[] = [];
