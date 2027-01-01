import { type FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { renderSVG } from "uqr";
import SiteHeader from "@/components/SiteHeader";
import { projectItems } from "@/lib/siteContent";
import { askOf } from "@/lib/suggestions";
import VisitorMap from "./admin/VisitorMap";
import "./admin-page.css";

interface Count { name: string; count: number }
interface Numbers {
  days: number;
  totals: { views: number; phones: number; visitors: number; returning: number };
  daily: { day: string; views: number }[];
  pages: Count[]; sources: Count[]; countries: Count[]; questions: Count[];
  returning: { from: string | null; days: number; last: string; pages: string[] }[];
}
type Door = { state: "loading" | "code" | "wrong" | "locked" | "down" } | { state: "setup"; secret: boolean; database: boolean } | { state: "in"; numbers: Numbers };

const RANGES = [7, 30, 90];
const dayName = (day: string) => new Date(`${day}T12:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
const pageName = (path: string) => {
  const project = projectItems.find(({ id }) => path === `/projects/${id}`);
  return project?.title ?? (path === "/" ? "Home" : path.slice(1).replace(/^(?:projects|writing)\//, "").replaceAll("-", " ").replace(/^./, first => first.toUpperCase()));
};
const regions = new Intl.DisplayNames("en", { type: "region" });
const countryName = (code: string) => regions.of(code) ?? code;
const times = (count: number, one: string) => `${count.toLocaleString()} ${one}${count === 1 ? "" : "s"}`;

/** 160 random bits, made in this browser. It goes to Google Authenticator and Vercel, and nowhere else. */
const newSecret = () => [...crypto.getRandomValues(new Uint8Array(32))].map(byte => "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567"[byte & 31]).join("");

function Setup({ secret, database }: { secret: boolean; database: boolean }) {
  const key = useMemo(newSecret, []);
  const [copied, setCopied] = useState(false);
  const code = useMemo(() => renderSVG(`otpauth://totp/seiler.page:Isaac?secret=${key}&issuer=seiler.page`, { border: 2 }), [key]);
  return <>
    <h1>Set up admin</h1>
    {!database && <section>
      <h2>Connect the database</h2>
      <p>In Vercel, open this project’s Storage tab, add Neon on its free plan, and connect it to this project.</p>
    </section>}
    {!secret && <section>
      <h2>Link Google Authenticator</h2>
      <p>Scan this in the app. The code is made here, in your browser, and changes each time this page loads.</p>
      <div className="admin-qr" role="img" aria-label="QR code for Google Authenticator" dangerouslySetInnerHTML={{ __html: code }} />
      <p>Then copy the same key into Vercel, under Settings, Environment Variables, with the name <code>ADMIN_SECRET</code>. Mark it sensitive, and don’t send it to anyone.</p>
      <button type="button" className="admin-button" onClick={() => void navigator.clipboard.writeText(key).then(() => setCopied(true))}>{copied ? "Copied" : "Copy the key"}</button>
    </section>}
    <section><p>Redeploy, and come back to this page.</p></section>
  </>;
}

/** The last code sent from this tab. A code only works once, and a wrong one counts towards the lock, so none goes twice. */
let sent = "";

/** Six cards over one real field, so typing, pasting, autofill and backspace all work as they would in any field. */
function SignIn({ state, onIn }: { state: "code" | "wrong" | "locked"; onIn: (code: string) => Promise<void> }) {
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [again, setAgain] = useState(false);
  const enter = async (digits: string) => {
    if (busy || digits.length !== 6) return;
    setAgain(digits === sent);
    if (digits !== sent) {
      sent = digits;
      setBusy(true);
      await onIn(digits);
      setBusy(false);
    }
    setCode("");
  };
  return <form className="admin-door" onSubmit={(event: FormEvent) => event.preventDefault()}>
    <h1 className="sr-only"><label htmlFor="admin-code">Six-digit code from Google Authenticator</label></h1>
    <div className="admin-code">
      <input id="admin-code" value={code} inputMode="numeric" autoComplete="one-time-code" autoFocus readOnly={busy} aria-describedby="admin-says"
        onChange={event => { const digits = event.target.value.replace(/\D/g, "").slice(0, 6); setCode(digits); void enter(digits); }}
        onSelect={({ currentTarget: field }) => { const end = field.value.length; if (field.selectionStart === field.selectionEnd && field.selectionEnd !== end) field.setSelectionRange(end, end); }} />
      {Array.from({ length: 6 }, (_, at) => <span key={at} aria-hidden="true" data-next={at === Math.min(code.length, 5) || undefined}>{code[at]}</span>)}
    </div>
    <p id="admin-says" role="status">{busy ? "Checking" : again ? "You’ve used that code. Wait for the next one." : state === "wrong" ? "That code didn’t work. Try the next one." : state === "locked" ? "Too many tries. Wait a while, then try again." : ""}</p>
  </form>;
}

/** Page views by day. Pointing at a day, or moving to it with the arrow keys, names it above. */
function Days({ daily }: { daily: Numbers["daily"] }) {
  const [at, setAt] = useState<number | null>(null);
  const most = Math.max(1, ...daily.map(({ views }) => views));
  const shown = at === null ? null : daily[at];
  return <figure className="admin-days">
    <figcaption><h2>Page views by day</h2><p aria-live="polite">{shown ? `${dayName(shown.day)}: ${times(shown.views, "view")}` : `Most in a day: ${most > 1 || daily.some(({ views }) => views) ? most.toLocaleString() : 0}`}</p></figcaption>
    <div className="admin-bars" role="group" aria-label="Page views by day. Use the arrow keys." tabIndex={0} onPointerLeave={() => setAt(null)} onBlur={() => setAt(null)}
      onKeyDown={event => {
        const by = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
        if (!by) return;
        event.preventDefault();
        setAt(now => Math.max(0, Math.min(daily.length - 1, (now ?? (by > 0 ? -1 : daily.length)) + by)));
      }}>
      {daily.map(({ day, views }, index) => <span key={day} data-at={at === index || undefined} onPointerEnter={() => setAt(index)} onPointerDown={() => setAt(index)}><i style={{ height: `${views / most * 100}%` }} /></span>)}
    </div>
    <div className="admin-ends" aria-hidden="true"><span>{dayName(daily[0].day)}</span><span>Today</span></div>
  </figure>;
}

/** The top five. With nothing to list, it isn't there. */
function List({ title, counts, name = String }: { title: string; counts: Count[]; name?: (name: string) => string }) {
  return counts.length > 0 && <section>
    <h2>{title}</h2>
    <ol>{counts.slice(0, 5).map(({ name: id, count }) => <li key={id}><span>{name(id)}</span><span>{count.toLocaleString()}</span></li>)}</ol>
  </section>;
}

function Visitors({ numbers, onRange, onLeave }: { numbers: Numbers; onRange: (days: number) => void; onLeave: () => void }) {
  const { totals, daily, days, countries, returning } = numbers;
  const phones = totals.views ? `${Math.round(totals.phones / totals.views * 100)}%` : "0%";
  return <>
    <div className="admin-top">
      <h1>Visitors</h1>
      <div role="group" aria-label="How far back">{RANGES.map(range => <button key={range} type="button" aria-pressed={range === days} onClick={() => onRange(range)}>{range} days</button>)}</div>
    </div>
    <dl className="admin-totals">
      {[["Page views", totals.views.toLocaleString()], ["Visitors", totals.visitors.toLocaleString()], ["Came back", totals.returning.toLocaleString()], ["On a phone", phones]].map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
    </dl>
    <Days daily={daily} />
    <VisitorMap countries={countries} nameOf={countryName} />
    <div className="admin-lists">
      <List title="Countries" counts={countries} name={countryName} />
      <List title="Top pages" counts={numbers.pages} name={pageName} />
      <List title="Linked from" counts={numbers.sources} />
      <List title="Tapped questions" counts={numbers.questions} name={askOf} />
      {returning.length > 0 && <section className="admin-back">
        <h2>People who came back</h2>
        <ol>{returning.map((person, index) => <li key={index}>
          <p><span>{person.from ?? "Came directly"}</span><span>{times(person.days, "day")}, last on {dayName(person.last)}</span></p>
          <p className="admin-quiet">{person.pages.map(pageName).filter((page, at, all) => page !== all[at - 1]).join(", then ")}</p>
        </li>)}</ol>
      </section>}
    </div>
    <div className="admin-foot"><p>Visitors only counts people with cookies on. This browser isn’t counted.</p><button type="button" onClick={onLeave}>Sign out</button></div>
  </>;
}

/** Isaac's own page. Everything in it comes from /api/admin, which answers only after a code. More sections go below the visitors. */
export default function AdminPage() {
  const [door, setDoor] = useState<Door>({ state: "loading" });
  // For a new phone: a new code to scan, which only counts once it is in Vercel.
  const again = new URLSearchParams(location.search).has("setup");
  const load = useCallback(async (days = 30) => {
    try {
      const response = await fetch(`/api/admin?days=${days}`);
      const answer = await response.json();
      if (answer.state === "in") setDoor({ state: "in", numbers: answer });
      else setDoor(answer);
    } catch { setDoor({ state: "down" }); }
  }, []);
  useEffect(() => { if (!again) void load(); }, [again, load]);
  useEffect(() => { document.title = "Admin | Isaac Seiler"; }, []);
  const enter = async (code: string) => {
    try {
      const response = await fetch("/api/admin", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code }) });
      const answer = await response.json() as Door;
      if (answer.state === "in") await load(); else setDoor(answer);
    } catch { setDoor({ state: "down" }); }
  };
  const leave = () => void fetch("/api/admin", { method: "DELETE" }).then(() => setDoor({ state: "code" }), () => setDoor({ state: "down" }));

  return <div className="min-h-screen bg-background text-foreground">
    <main className="admin-page" aria-busy={door.state === "loading" && !again}>
      {again ? <Setup secret={false} database />
        : door.state === "setup" ? <Setup {...door} />
        : door.state === "in" ? <Visitors numbers={door.numbers} onRange={days => void load(days)} onLeave={leave} />
        : door.state === "down" ? <><h1>The numbers didn’t load</h1><p className="admin-quiet">The database may be asleep or over its free limit. The rest of the site still works.</p><button type="button" className="admin-button" onClick={() => void load()}>Try again</button></>
        : door.state !== "loading" && <SignIn state={door.state} onIn={enter} />}
    </main>
    <SiteHeader />
  </div>;
}
