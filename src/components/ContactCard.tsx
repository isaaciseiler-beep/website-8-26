import { type FormEvent, useEffect, useRef, useState } from "react";
import { ArrowUp } from "lucide-react";
import { sendContactNote } from "@/lib/chatClient";
import { CONTACT_EMAIL } from "@/lib/site";

const noteId = () => globalThis.crypto?.randomUUID?.() ?? `note-${Date.now()}-${Math.random().toString(36).slice(2)}`;

/** A note to Isaac, written inside the conversation. What the visitor typed stays until it has really been sent. */
export default function ContactCard({ onSent }: { onSent: (message: string, email: string) => void }) {
  const [note, setNote] = useState({ name: "", email: "", message: "", website: "" });
  const [state, setState] = useState<"writing" | "sending" | "failed">("writing");
  const [id] = useState(noteId);
  const opened = useRef(Date.now());
  const first = useRef<HTMLInputElement>(null);
  const area = useRef<HTMLTextAreaElement>(null);
  const live = useRef(true);
  useEffect(() => {
    live.current = true;
    // A phone would bring up its keyboard unasked.
    if (window.matchMedia?.("(hover: hover)")?.matches) first.current?.focus({ preventScroll: true });
    return () => { live.current = false; };
  }, []);
  // The message box grows with what is written.
  useEffect(() => {
    const element = area.current;
    if (!element) return;
    element.style.height = "auto";
    element.style.height = `${Math.min(element.scrollHeight, 180)}px`;
  }, [note.message]);

  const change = (field: keyof typeof note) => (event: { target: { value: string } }) => { setNote(current => ({ ...current, [field]: event.target.value })); setState("writing"); };
  const ready = note.name.trim() && note.message.trim().length > 1 && /^\S+@\S+\.\S{2,}$/.test(note.email.trim());
  const send = async (event: FormEvent) => {
    event.preventDefault();
    if (!ready || state === "sending") return;
    setState("sending");
    try {
      await sendContactNote({ ...note, id, took: Date.now() - opened.current });
      if (live.current) onSent(note.message.trim(), note.email.trim());
    } catch {
      if (live.current) setState("failed");
    }
  };
  const mail = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(`Hello from ${note.name.trim()}`)}&body=${encodeURIComponent(note.message.trim())}`;

  return (
    <form className="ask-letter" aria-label="Write to Isaac" onSubmit={event => void send(event)} data-state={state}>
      <input ref={first} value={note.name} onChange={change("name")} placeholder="Your name" aria-label="Your name" autoComplete="name" maxLength={100} disabled={state === "sending"} />
      <input type="email" value={note.email} onChange={change("email")} placeholder="Your email" aria-label="Your email" autoComplete="email" inputMode="email" autoCapitalize="none" spellCheck={false} maxLength={200} disabled={state === "sending"} />
      <textarea ref={area} value={note.message} onChange={change("message")} placeholder="Your message" aria-label="Your message" rows={3} maxLength={4000} disabled={state === "sending"} />
      {/* Out of sight and out of the tab order. Only a script fills it in. */}
      <input className="ask-letter-trap" value={note.website} onChange={change("website")} name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" />
      <div className="ask-letter-foot">
        <p role="status">{state === "sending" ? "Sending…" : state === "failed" ? <>That didn’t send. Try again, or <a href={mail}>use your own email</a>.</> : "Goes to Isaac’s inbox"}</p>
        <button type="submit" disabled={!ready || state === "sending"} aria-label="Send to Isaac"><ArrowUp size={18} aria-hidden="true" /></button>
      </div>
    </form>
  );
}
