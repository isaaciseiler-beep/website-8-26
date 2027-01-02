/** The visitor wants to write to Isaac, so the chat brings out its email form. Shared by the hosted chat and the one on the visitor's computer. */
export const wantsToWrite = (question: string) => {
  const text = question.toLowerCase().replace(/[’]/g, "'");
  if (/\b(?:linkedin|github|substack|goodreads|newsletter)\b/.test(text)) return false;
  return /\b(?:contact|get in touch|reach out)\b|\breach (?:isaac|him|them)\b|\b(?:e-?mail|message|text|dm|call|write|talk|speak|chat)(?: (?:to|with))? (?:isaac|him|them)\b|\b(?:isaac's|his|their) (?:contact|e-?mail)\b|\bsend (?:isaac |him |them )?(?:an? |my )?(?:note|message|e-?mail)\b|^(?:e-?mail|email (?:address|form))\W*$|\b(?:hire|work with|collaborate with|meet with|interview) (?:isaac|him|them)\b/.test(text);
};
