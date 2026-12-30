/** Ties the last few words together, so a paragraph never ends on a stray word. */
export const closeLine = (text: string, least = 12) => {
  const from = text.lastIndexOf(" ", text.length - least);
  return from < text.length / 2 ? text : text.slice(0, from + 1) + text.slice(from + 1).replaceAll(" ", "\u00a0");
};
