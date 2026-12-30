import { type FormEvent, type MutableRefObject, useEffect, useLayoutEffect, useRef, useState } from "react";
import { ArrowUp } from "lucide-react";
import { sendContactNote } from "@/lib/chatClient";
import type { Spot } from "@/lib/chatMotion";
import { CONTACT_EMAIL } from "@/lib/site";

export interface Letter { name: string; email: string; message: string; website: string }
const noteId = () => globalThis.crypto?.randomUUID?.() ?? `note-${Date.now()}-${Math.random().toString(36).slice(2)}`;

/** The lines under a reply where a visitor writes to Isaac. What they typed stays until it has really been sent. */
export default function ContactCard({ draft, onSent }: { draft: MutableRefObject<Letter>; onSent: (message: string, email: string, from: Spot) => void }) {
  const [note, setNote] = useState(draft.current);
  const [state, setState] = useState<"writing" | "sending" | "failed">("writing");
  const [id] = useState(noteId);
  const opened = useRef(Date.now());
  const form = useRef<HTMLFormElement>(null);
  const first = useRef<HTMLInputElement>(null);
  const area = useRef<HTMLTextAreaElement>(null);
  const live = useRef(true);
  useEffect(() => {
    live.current = true;
    // A phone would bring up its keyboard unasked.
    if (window.matchMedia?.("(hover: hover)")?.matches) first.current?.focus({ preventScroll: true });
    return () => { live.current = false; };
  }, []);
  // One line to begin with, and as many as it takes after that.
  useLayoutEffect(() => {
    const element = area.current;
    if (!element) return;
    element.style.height = "0";
    element.style.height = `${Math.min(element.scrollHeight, 200)}px`;
  }, [note.message]);

  const change = (field: keyof Letter) => (event: { target: { value: string } }) => { draft.current = { ...note, [field]: event.target.value }; setNote(draft.current); setState("writing"); };
  const ready = Boolean(note.name.trim() && note.message.trim().length > 1 && /^\S+@\S+\.\S{2,}$/.test(note.email.trim()));
  const send = async (event: FormEvent) => {
    event.preventDefault();
    if (!ready || state === "sending") return;
    setState("sending");
    try {
      await sendContactNote({ ...note, id, took: Date.now() - opened.current });
      if (live.current) onSent(note.message.trim(), note.email.trim(), form.current!.getBoundingClientRect());
    } catch {
      if (live.current) setState("failed");
    }
  };
  const mail = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(`Hello from ${note.name.trim()}`)}&body=${encodeURIComponent(note.message.trim())}`;
  const sending = state === "sending";

  return (
    <form ref={form} className="ask-letter" aria-label="Write to Isaac" onSubmit={event => void send(event)} data-state={state}>
      <input ref={first} value={note.name} onChange={change("name")} placeholder="Your name" aria-label="Your name" autoComplete="name" maxLength={100} disabled={sending} />
      <input type="email" value={note.email} onChange={change("email")} placeholder="Your email" aria-label="Your email" autoComplete="email" inputMode="email" autoCapitalize="none" spellCheck={false} maxLength={200} disabled={sending} />
      <div className="ask-letter-last">
        <textarea ref={area} value={note.message} onChange={change("message")} placeholder="Your message" aria-label="Your message" rows={1} maxLength={4000} disabled={sending} />
        <button type="submit" data-ready={ready || undefined} disabled={!ready || sending} aria-label="Send to Isaac"><ArrowUp size={18} aria-hidden="true" /></button>
      </div>
      {/* Out of sight and out of the tab order. Only a script fills it in. */}
      <input className="ask-letter-trap" value={note.website} onChange={change("website")} name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" />
      <p className="ask-letter-news" role="status">{sending ? <span className="sr-only">Sending</span> : state === "failed" && <>That didn’t send. Try again, or <a href={mail}>use your own email</a>.</>}</p>
    </form>
  );
}
