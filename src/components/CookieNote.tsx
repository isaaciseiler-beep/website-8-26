import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { Link } from "react-router-dom";
import { allowCookies, dismissNote, refuseCookies, useVisits } from "@/lib/visits";
import "./cookie-note.css";

/** How long it takes to leave (--motion-panel). */
const LEAVE_MS = 420;
/** It opens once. On the next page it is simply there. */
let opened = false;

/** A quiet word about cookies, in the chat box's grey, breathing the way the box once did while it thought. */
export default function CookieNote() {
  const { note } = useVisits();
  // It keeps its words while it leaves.
  const [shown, setShown] = useState(note);
  useEffect(() => {
    if (note) { setShown(note); return; }
    const timer = window.setTimeout(() => setShown(null), LEAVE_MS);
    return () => window.clearTimeout(timer);
  }, [note]);
  const [arriving] = useState(() => !opened);
  useEffect(() => { if (shown) opened = true; }, [shown]);
  if (!shown) return null;
  const cookies = <Link to="/privacy">cookies</Link>;
  return (
    <section className="cookie-note" aria-label="Cookies" data-arriving={arriving || undefined} data-leaving={!note || undefined} {...(note ? {} : { inert: "" })}>
      <div><div className="cookie-note-card">
        {shown === "ask" ? <>
          <p>Use {cookies} to remember your visits?</p>
          <button type="button" onClick={refuseCookies}>Decline</button>
          <button type="button" onClick={allowCookies}>Accept</button>
        </> : <>
          <p>By using this site, you accept {cookies}.</p>
          <button type="button" onClick={refuseCookies}>Opt out</button>
          <button type="button" className="cookie-note-close" onClick={dismissNote} aria-label="Dismiss"><X size={16} strokeWidth={1.75} aria-hidden="true" /></button>
        </>}
      </div></div>
    </section>
  );
}
