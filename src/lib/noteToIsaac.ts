import { CONTACT_EMAIL } from "@/lib/site";

/** Writing to Isaac, one question at a time, in the same box as everything else. */
export type NoteStep = "name" | "email" | "message" | "review" | "change" | "sending";
export interface NoteDraft { step: NoteStep; name: string; email: string; message: string; id: string; since: number; /** Only this one thing is being changed. */ editing?: boolean }

const newId = () => globalThis.crypto?.randomUUID?.() ?? `note-${Date.now()}-${Math.random().toString(36).slice(2)}`;
export const startNote = (): NoteDraft => ({ step: "name", name: "", email: "", message: "", id: newId(), since: Date.now() });

export const NOTE_HINTS: Partial<Record<NoteStep, string>> = { name: "Your name", email: "Your email", message: "Your message", change: "Name, email, or message" };
export const REVIEW = "Here’s your note. Ready to send?";
export const STOPPED = "No problem. Nothing was sent.";

export const CHANGE = "What should change: your name, your email, or the message?";

const EMAIL = /[^\s@<>,;"]+@[^\s@<>,;"]+\.[^\s@<>,;".]{2,}/;
const first = (name: string) => name.split(" ")[0];
const ASK: Record<"name" | "email" | "message", (draft: NoteDraft) => string> = {
  name: () => "What’s your name?",
  email: ({ name }) => `Thanks, ${first(name)}. What’s your email, so Isaac can reply?`,
  message: () => "Got it. What would you like to say?",
};
/** "Never mind" ends it wherever they are. In the message itself, only when that is all they wrote. */
export const backsOut = (text: string) => /^\W*(?:(?:actually|oh|no|nah|ok(?:ay)?|sorry)\W+)*(?:never ?mind|nvm|cancel(?: (?:it|that|this))?|stop|forget (?:it|this|that)|quit|exit|don['’]t send(?: it)?|no thanks?(?: you)?)\W*$/i.test(text);
/** A question in the middle means they have moved on. */
export const movesOn = (step: NoteStep, text: string) => (step === "name" || step === "email") && /\?\s*$/.test(text) && !EMAIL.test(text);

export type NoteReply = { draft: NoteDraft | null; say: string; send?: boolean };

/** Takes what was typed and says what comes next. */
export function answerNote(draft: NoteDraft, typed: string): NoteReply {
  const text = typed.trim();
  if (backsOut(text)) return { draft: null, say: STOPPED };
  const next = (step: "email" | "message", filled: NoteDraft): NoteReply =>
    draft.editing ? { draft: { ...filled, step: "review", editing: false }, say: "Updated. Ready to send?" } : { draft: { ...filled, step }, say: ASK[step](filled) };
  switch (draft.step) {
    case "name": {
      const name = text.replace(/^(?:(?:hi|hey|hello)\W+)?(?:my name(?:['’]s| is)|i['’]m|i am|it['’]s|this is|call me)\s+/i, "").replace(/[.!,]+$/, "").slice(0, 100);
      if (!name || EMAIL.test(name)) return { draft, say: "And your name?" };
      return next("email", { ...draft, name });
    }
    case "email": {
      const email = text.match(EMAIL)?.[0].replace(/[.!)]+$/, "");
      if (!email) return { draft, say: "That doesn’t look like a full email address. Could you check it?" };
      return next("message", { ...draft, email: email.slice(0, 200) });
    }
    case "message":
      if (text.length < 2) return { draft, say: "A little more than that?" };
      return { draft: { ...draft, message: text, step: "review", editing: false }, say: draft.editing ? "Updated. Ready to send?" : REVIEW };
    case "change": {
      const field = /\bname\b/i.test(text) ? "name" : /\be-?mail|address\b/i.test(text) ? "email" : /\bmessage|note|text|words?\b/i.test(text) ? "message" : undefined;
      return field ? changeNote(draft, field) : { draft, say: "Your name, your email, or the message?" };
    }
    default:
      if (/^\W*(?:yes|yep|yeah|yup|sure|send(?: it)?|go(?: ahead)?|ok(?:ay)?|looks good|perfect|do it|try again|please(?: do)?)\W*$/i.test(text)) return { draft, say: "", send: true };
      if (/^\W*(?:no|edit|change|wait|fix)\b/i.test(text)) return { draft: { ...draft, step: "change" }, say: CHANGE };
      return { draft, say: "Send it when you’re ready, or edit it first." };
  }
}
export const changeNote = (draft: NoteDraft, field: "name" | "email" | "message"): NoteReply =>
  ({ draft: { ...draft, step: field, editing: true }, say: field === "name" ? "What name should it say?" : field === "email" ? "What’s the right email?" : "Go ahead, it’s back in the box." });

/** Said instead of taking a note when the site has no way to send one. */
export const BY_EMAIL = `Email is the best way to reach Isaac: ${CONTACT_EMAIL}`;
export const OWN_MAIL = `mailto:${CONTACT_EMAIL}`;
/** The way out when sending fails: the same note, in their own mail app. */
export const mailNote = ({ name, message }: NoteDraft) => `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(`Hello from ${name}`)}&body=${encodeURIComponent(message)}`;
