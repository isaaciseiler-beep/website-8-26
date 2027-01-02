/** Isaac wrote the project pages as "I", and the chat must not repeat that as if it were him. What other people said stays as they said it. */
export const aboutHim = (text: string) => text.split(/(“[^”]*”|"[^"]*")/).map((part, at) => at % 2 ? part : part
  .replace(/\bI['’]m\b/g, "Isaac is").replace(/\bI['’]ve\b/g, "Isaac has").replace(/\bI['’]d\b/g, "Isaac would").replace(/\bI['’]ll\b/g, "Isaac will").replace(/\bI am\b/g, "Isaac is").replace(/\bI have\b/g, "Isaac has")
  .replace(/\bI\b/g, "Isaac").replace(/\b[Mm]yself\b/g, "himself").replace(/\b[Mm](?:y|ine)\b/g, "Isaac's").replace(/\bme\b/g, "Isaac")).join("");
