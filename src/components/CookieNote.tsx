import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { allowCookies, dismissNote, refuseCookies, useVisits } from "@/lib/visits";
import "./cookie-note.css";

/** How long it takes to leave (--motion-panel). */
const LEAVE_MS = 420;
/** Where nobody has to answer, it goes by itself once there has been time to read it. */
const READ_MS = 12_000;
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
  const [held, setHeld] = useState(false);
  useEffect(() => {
    if (note !== "tell" || held) return;
    const timer = window.setTimeout(dismissNote, READ_MS);
    return () => window.clearTimeout(timer);
  }, [note, held]);
  const [arriving] = useState(() => !opened);
  useEffect(() => { if (shown) opened = true; }, [shown]);
  if (!shown) return null;
  const cookies = <Link to="/privacy">cookies</Link>;
  return (
    <section className="cookie-note" aria-label="Cookies" data-arriving={arriving || undefined} data-leaving={!note || undefined} {...(note ? {} : { inert: "" })}>
      <div><div className="cookie-note-card" onPointerEnter={() => setHeld(true)} onPointerLeave={() => setHeld(false)} onFocus={() => setHeld(true)} onBlur={() => setHeld(false)}>
        {shown === "ask" ? <>
          <p>Allow {cookies} to count visits?</p>
          <button type="button" className="cookie-note-choice" onClick={refuseCookies}>Decline</button>
          <button type="button" className="cookie-note-choice" onClick={allowCookies}>Accept</button>
        </> : <>
          <p>By using this site, you accept {cookies}</p>
          <button type="button" className="cookie-note-choice" onClick={refuseCookies}>Opt out</button>
        </>}
      </div></div>
    </section>
  );
}
