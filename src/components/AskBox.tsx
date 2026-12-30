import { type FormEvent, type KeyboardEvent, type ReactNode, useEffect, useLayoutEffect, useRef, useState } from "react";
import { ArrowRight, ArrowUp, Heart, Mic, Square, ThumbsUp, X } from "lucide-react";
import { useKeyboardLift } from "@/hooks/useKeyboardLift";
import { useMotionPreference } from "@/hooks/useMotionPreference";
import { useTimesDrag } from "@/hooks/useTimesDrag";
import { askSiteAssistant, type LinkPreview, MAX_CHAT_USER_MESSAGES, type Tapback } from "@/lib/chatClient";
import { flyIn, type Spot, throwConfetti } from "@/lib/chatMotion";
import { listen, type Sound, VoiceError, voiceSupported, type VoiceProblem } from "@/lib/voice";
import ContactCard, { type Letter } from "@/components/ContactCard";
import LinkCard from "@/components/LinkCard";
import VoiceNote from "@/components/VoiceNote";
import VoiceWave, { type Voice, type VoiceStage } from "@/components/VoiceWave";
import "./ask-box.css";

interface Message {
  id: number;
  from: "visitor" | "site";
  /** Empty while the reply is being written. */
  text?: string;
  /** A page to read next, sent as its own message. */
  card?: LinkPreview;
  /** The reply holds the email form, or a button that brings it out. */
  letter?: "form" | "offer";
  /** Said out loud, so it can be played back. */
  sound?: Sound;
  /** The chat's reaction to it. */
  tapback?: Tapback;
  /** Written to Isaac, not to the chat, so it never goes to the AI. */
  personal?: boolean;
  state?: "sent" | "delivered" | "read" | "failed";
  at: number;
  readAt?: number;
  /** On its way out. */
  leaving?: boolean;
}
/** Where a message was written, so it can lift out of there. */
interface Departure { id: number; from: Spot; grows?: boolean; fill?: string }

/** The message lands, is read, then the dots appear, then the reply. Fast replies still take this long, so nothing flashes by. */
const DELIVERED_AFTER = 450;
const READ_AFTER = 950;
const DOTS_AFTER = 1150;
const REPLY_AFTER = 1900;
/** A longer reply takes a little longer to type. */
const typing = (text: string) => REPLY_AFTER + Math.min(700, text.length * 7);
const BREATH = 380;
const nextTyping = (text: string) => 650 + Math.min(900, text.length * 9);
const LINK_AFTER = 600;
const LEAVE = 240;
const wait = (time: number) => new Promise(resolve => window.setTimeout(resolve, time));
const hour = (time: number) => new Date(time).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
const INVITE = "Write it here and it goes straight to Isaac.";
const CONGRATS = /\bcongrat|\bmazel tov\b/i;

/** The conversation outlives the page, so opening a card doesn't end it. It is gone when the tab is. */
let kept: { thread: Message[]; count: number } = { thread: [], count: 0 };
export const forgetConversation = () => { kept = { thread: [], count: 0 }; };
const settled = (thread: Message[]) => thread.filter(message => !message.leaving && (message.from === "visitor" || message.text || message.card || message.letter))
  .map((message, index, all) => message.from === "visitor" && !message.personal && all[index + 1]?.from !== "site" ? { ...message, state: "failed" as const } : message);

/** What was said so far, one turn each. A reply sent as three texts is still one reply. */
const turnsOf = (thread: Message[]) => {
  const turns: Array<{ role: "user" | "assistant"; content: string }> = [];
  for (const { from, text, personal } of thread) {
    if (!text || personal) continue;
    const last = turns[turns.length - 1];
    if (from === "visitor") { if (last?.role === "user") turns.pop(); turns.push({ role: "user", content: text }); }
    else if (last?.role === "assistant") last.content += ` ${text}`;
    else if (last) turns.push({ role: "assistant", content: text });
  }
  if (turns[turns.length - 1]?.role === "user") turns.pop();
  return turns.slice(-2 * (MAX_CHAT_USER_MESSAGES - 1));
};

const VOICE_NOTES: Record<VoiceProblem, string> = {
  denied: "The microphone is blocked. Allow it in your browser, or type instead.",
  "no-mic": "No microphone found. You can type instead.",
  "in-use": "Another app is using the microphone. Close it, or type instead.",
  quiet: "I didn’t catch that. Tap the mic to try again.",
  busy: "That’s a lot of questions. Give it a minute, or type instead.",
  unavailable: "Voice isn’t working right now. You can type instead.",
};

/** Addresses in a reply can be tapped. */
const withAddresses = (text: string): ReactNode[] => text.split(/([\w.+-]+@[\w-]+\.[\w.-]*\w)/).map((part, index) => index % 2 ? <a key={index} href={`mailto:${part}`}>{part}</a> : part);

const TAPBACKS: Record<Tapback, [label: string, mark: ReactNode]> = {
  heart: ["The chat loved this", <Heart key="heart" size={15} fill="currentColor" strokeWidth={0} />],
  like: ["The chat liked this", <ThumbsUp key="like" size={14} fill="currentColor" strokeWidth={0} />],
  haha: ["The chat laughed at this", <b key="haha">HA<br />HA</b>],
  wow: ["The chat was surprised by this", <b key="wow" data-big="">!!</b>],
};

/** One side of the conversation. The dots grow into the reply that replaces them, and a reply grows into the form. */
function Bubble({ message, last, onWrite, departure, letter }: { message: Message; last: boolean; onWrite: () => void; departure?: Departure; letter?: ReactNode }) {
  const reduced = useMotionPreference();
  const bubble = useRef<HTMLDivElement>(null);
  const size = useRef<{ width: number; height: number } | null>(null);
  const shown = useRef(message.text);
  const { text, card, sound } = message;
  const kind = message.letter;

  // Keeps the size it had on screen, for whatever it turns into next.
  useEffect(() => {
    const element = bubble.current;
    if (!element || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => { size.current = { width: element.offsetWidth, height: element.offsetHeight }; });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  useLayoutEffect(() => {
    if (departure && !reduced && bubble.current) return flyIn(bubble.current, departure.from, departure);
    // A message leaves once, when it first appears.
  }, []);
  useLayoutEffect(() => {
    const element = bubble.current;
    if (!element) return;
    const before = size.current;
    const { offsetWidth: width, offsetHeight: height } = element;
    size.current = { width, height };
    const same = shown.current === text;
    shown.current = text;
    if (!before || reduced || !element.animate || before.width === width && before.height === height) return;
    const words = element.querySelector<HTMLElement>(".ask-words")!;
    // The words keep their final lines while the bubble opens around them.
    words.style.width = `${Math.ceil(parseFloat(getComputedStyle(element).width))}px`;
    element.dataset.growing = "";
    const grow = element.animate([{ width: `${before.width}px`, height: `${before.height}px` }, { width: `${width}px`, height: `${height}px` }], { duration: 440, easing: kind || same ? "cubic-bezier(.3, .9, .3, 1)" : "cubic-bezier(.3, 1.12, .4, 1)" });
    if (!same) words.animate([{ opacity: 0 }, { opacity: 0, offset: .3 }, { opacity: 1 }], { duration: 440, easing: "ease-out" });
    const rest = () => { words.style.width = ""; delete element.dataset.growing; };
    grow.onfinish = rest;
    return () => { grow.cancel(); rest(); };
  }, [text, kind, reduced]);

  return (
    <div ref={bubble} className="ask-bubble" data-tail={last || undefined} data-kind={card ? "card" : kind === "form" ? "form" : undefined}>
      <div className="ask-clip"><div className="ask-words">
        {card ? <LinkCard card={card} />
          : kind === "offer" ? <button type="button" className="ask-write" onClick={onWrite}>Write to Isaac <ArrowRight size={16} aria-hidden="true" /></button>
          : text ? <>{sound && <VoiceNote sound={sound} />}<p data-said={sound && "" }>{message.from === "site" ? withAddresses(text) : text}</p>{letter}</>
          : <span className="ask-dots" role="img" aria-label="Writing a reply"><i /><i /><i /></span>}
      </div></div>
      {message.tapback && <span className="ask-tapback" role="img" aria-label={TAPBACKS[message.tapback][0]}>{TAPBACKS[message.tapback][1]}</span>}
    </div>
  );
}

// A conversation with the site, laid out like Messages. The API key stays in /api/chat.
// The bar sits at the foot of its pane and the thread rises above it, so the bar never moves.
interface AskBoxProps {
  /** The project beside the box. A question that names nothing else is about it. */
  about?: string;
  /** The quiet prompt inside the box. */
  prompt?: string;
  /** What the prompt turns into when the box is clicked: a real question, ready to send or change. */
  question?: string;
}

export default function AskBox({ about, prompt = "Ask about Isaac’s work", question: starter = "What has Isaac worked on?" }: AskBoxProps) {
  const [question, setQuestion] = useState("");
  const reduced = useMotionPreference();
  const [thread, setThread] = useState<Message[]>(() => kept.thread);
  /** Messages from an earlier page are simply there. Only new ones arrive. */
  const [old] = useState(() => new Set(kept.thread.map(message => message.id)));
  /** On a phone the thread covers the page, so it can be put away. It starts that way on the next page. */
  const [folded, setFolded] = useState(() => kept.thread.length > 0);
  const [busy, setBusy] = useState(false);
  const [voice, setVoice] = useState<VoiceStage>("off");
  const [spoken, setSpoken] = useState(false);
  /** The question in the box is the site's own, untouched so far. */
  const [suggested, setSuggested] = useState(false);
  const [above, setAbove] = useState(false);
  const [below, setBelow] = useState(false);
  const sounding = useRef<Voice>({ level: 0, tone: [0, 0, 0] });
  const [note, setNote] = useState("");
  const [canSpeak] = useState(voiceSupported);
  const recording = useRef<ReturnType<typeof listen> | null>(null);
  const field = useRef<HTMLInputElement>(null);
  useKeyboardLift(field);
  const count = useRef(kept.count);
  const scroller = useRef<HTMLDivElement>(null);
  useTimesDrag(scroller, thread.length > 0);
  const mounted = useRef(true);
  const latest = useRef(thread);
  latest.current = thread;
  const departure = useRef<Departure>();
  /** The last thing said out loud, until it is sent or changed. */
  const said = useRef<{ text: string; sound: Sound } | null>(null);
  const letter = useRef<Letter>({ name: "", email: "", message: "", website: "" });

  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; recording.current?.cancel(); kept = { thread: settled(latest.current), count: count.current }; };
  }, []);

  const change = (id: number, next: Partial<Message>) => setThread(messages => messages.map(message => message.id === id ? { ...message, ...next } : message));

  const add = (message: Omit<Message, "id" | "at">) => {
    const id = count.current += 1;
    setThread(messages => [...messages, { ...message, id, at: Date.now() }]);
    return id;
  };
  const toEnd = () => { if (scroller.current) scroller.current.scrollTop = 0; };

  /** One form at a time, always in the newest reply. */
  const bringLetter = (kind: "form" | "offer", into?: number) => {
    const id = into ?? (count.current += 1);
    setThread(messages => {
      if (kind === "offer" && messages.some(message => message.letter === "form")) return messages;
      const rest = messages.filter(message => message.id === id || message.letter !== "offer").map(message => message.letter && message.id !== id ? { ...message, letter: undefined } : message);
      return into === undefined ? [...rest, { id, from: "site", letter: kind, at: Date.now() }] : rest.map(message => message.id === id ? { ...message, text: message.text ?? INVITE, letter: kind, personal: message.personal ?? !message.text } : message);
    });
    toEnd();
  };
  const letterSent = async (form: number, message: string, email: string, from: Spot) => {
    const id = count.current += 1;
    letter.current = { name: "", email: "", message: "", website: "" };
    // The form's own words close up and leave as the visitor's message.
    const page = scroller.current?.closest(".ask-thread");
    departure.current = { id, from, grows: true, fill: page ? `hsl(${getComputedStyle(page).getPropertyValue("--theirs")})` : undefined };
    setThread(messages => [...messages.map(entry => entry.id === form ? { ...entry, letter: undefined } : entry), { id, from: "visitor", text: message, state: "delivered", personal: true, at: Date.now() }]);
    toEnd();
    await wait(DOTS_AFTER);
    if (!mounted.current) return;
    const reply = add({ from: "site", personal: true });
    await wait(REPLY_AFTER - DOTS_AFTER + 300);
    if (mounted.current) change(reply, { text: `Sent. When Isaac writes back, it’ll come to ${email}.`, at: Date.now() });
  };

  const send = async (id: number, content: string, earlier: Message[]) => {
    setBusy(true);
    const reply = count.current += 1;
    const sent = Date.now();
    const timers = [
      window.setTimeout(() => change(id, { state: "delivered" }), DELIVERED_AFTER),
      window.setTimeout(() => change(id, { state: "read", readAt: Date.now() }), READ_AFTER),
      window.setTimeout(() => setThread(messages => [...messages, { id: reply, from: "site", at: Date.now() }]), DOTS_AFTER),
    ];
    try {
      // Follow-ups make sense only with what came before, up to what the server accepts.
      const result = await askSiteAssistant([...turnsOf(earlier), { role: "user", content }], undefined, { brief: true, about });
      const parts = (result.parts?.length ? result.parts : [result.message ?? ""]).map(part => part.replace(/\s+/g, " ").trim());
      const justReacted = earlier.filter(message => message.from === "visitor").pop()?.tapback;
      if (result.reaction && result.reaction !== justReacted) {
        await wait(READ_AFTER + 120 - (Date.now() - sent));
        if (!mounted.current) return;
        change(id, { tapback: result.reaction });
      }
      await wait(typing(parts[0]) - (Date.now() - sent));
      if (!mounted.current) return;
      change(reply, { text: parts[0], at: Date.now() });
      let newest = reply;
      for (const part of parts.slice(1)) {
        await wait(BREATH);
        if (!mounted.current) return;
        newest = add({ from: "site" });
        await wait(nextTyping(part));
        if (!mounted.current) return;
        change(newest, { text: part, at: Date.now() });
      }
      for (const card of result.previews?.slice(0, 2) ?? []) {
        await wait(LINK_AFTER);
        if (!mounted.current) return;
        add({ from: "site", card });
      }
      if (result.contact) {
        await wait(LINK_AFTER);
        if (!mounted.current) return;
        bringLetter(result.contact, result.contact === "form" ? newest : undefined);
      }
    } catch {
      await wait(DOTS_AFTER + 200 - (Date.now() - sent));
      timers.forEach(window.clearTimeout);
      if (!mounted.current) return;
      change(reply, { leaving: true });
      change(id, { state: "failed" });
      await wait(LEAVE);
      if (!mounted.current) return;
      setThread(messages => messages.filter(message => message.id !== reply));
    }
    setBusy(false);
  };

  const ask = (text: string) => {
    const content = text.trim();
    if (!content || busy) return;
    recording.current?.cancel();
    // Sent as spoken, it goes as a voice message. Edited, it is only text.
    const sound = said.current?.text === content ? said.current.sound : undefined;
    said.current = null;
    setQuestion("");
    setSuggested(false);
    setNote("");
    setFolded(false);
    const id = count.current += 1;
    const box = field.current?.getBoundingClientRect();
    // The words leave from exactly where they were typed.
    departure.current = box && { id, from: { left: box.left - 9, top: box.top, width: box.width, height: box.height - Math.max(0, (box.height - 39) / 2) } };
    setThread([...thread, { id, from: "visitor", text: content, state: "sent", sound, at: Date.now() }]);
    toEnd();
    if (CONGRATS.test(content) && !reduced) window.setTimeout(throwConfetti, 520);
    void send(id, content, thread);
  };
  const retry = (message: Message) => {
    if (busy) return;
    // It goes again as the newest message, the way Messages does it.
    const earlier = thread.filter(({ id }) => id !== message.id);
    setThread([...earlier, { ...message, state: "sent", at: Date.now() }]);
    void send(message.id, message.text!, earlier);
  };

  /** Clicking the empty box turns its prompt into the question behind it. Typed words are never touched. */
  const suggest = () => {
    if (question || voice !== "off" || document.activeElement === field.current || thread.some(message => message.text === starter)) return;
    setQuestion(starter);
    setSuggested(true);
    setSpoken(true);
  };
  const clear = () => { setQuestion(""); setSuggested(false); };
  // The cursor waits at the end of a question it was handed.
  useLayoutEffect(() => {
    const input = field.current;
    if (suggested && input) requestAnimationFrame(() => { input.setSelectionRange(input.value.length, input.value.length); input.scrollLeft = input.scrollWidth; });
  }, [suggested]);
  const fieldKey = (event: KeyboardEvent) => {
    // Untouched, the whole question goes at once.
    if (suggested && (event.key === "Backspace" || event.key === "Escape")) { event.preventDefault(); event.stopPropagation(); clear(); }
  };
  /** The fades show only where there is more to see. */
  const measure = () => {
    const element = scroller.current;
    if (!element) return;
    const up = -element.scrollTop;
    setBelow(up > 2);
    setAbove(element.scrollHeight - element.clientHeight - up > 2);
  };
  useEffect(() => {
    const element = scroller.current;
    if (!element || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    observer.observe(element.firstElementChild!);
    return () => observer.disconnect();
  }, [thread.length > 0]);

  const submit = (event: FormEvent) => { event.preventDefault(); ask(question); };

  // The words land in the field to check. Nothing is sent until the visitor sends it.
  const speak = async () => {
    if (recording.current) { recording.current.stop(); return; }
    setNote("");
    setVoice("asking");
    const session = recording.current = listen({
      onStart: () => setVoice("listening"),
      onLevel: (level, tone) => { sounding.current = { level, tone }; },
      onWriting: () => setVoice("writing"),
    });
    try {
      const words = await session.text;
      if (!mounted.current) return;
      setSpoken(true);
      const sound = session.sound?.();
      said.current = sound ? { text: words.trim(), sound } : null;
      setQuestion(current => `${current.trim()} ${words}`.trim().slice(0, 500));
      // A phone would cover the page with its keyboard.
      if (window.matchMedia("(hover: hover)").matches) field.current?.focus({ preventScroll: true });
    } catch (error) {
      if (mounted.current && error instanceof VoiceError) setNote(VOICE_NOTES[error.problem]);
    } finally {
      sounding.current = { level: 0, tone: [0, 0, 0] };
      recording.current = null;
      if (mounted.current) setVoice("off");
    }
  };

  const lastSent = thread.filter(message => message.from === "visitor").pop()?.id;
  const active = busy || voice !== "off" || Boolean(note) || Boolean(question) || thread.length > 0;

  return (
    <section className="ask-box" data-active={active || undefined} aria-label="Ask about Isaac">
      <div className="ask-box-card">
        <form className="ask-box-form" data-voice={voice} data-mic={canSpeak || undefined} data-talking={thread.length > 0 || undefined} onSubmit={submit}>
          {canSpeak && (
            <button type="button" className="ask-box-mic" data-voice={voice} disabled={voice === "writing"} onClick={() => void speak()}
              aria-label={voice === "off" ? "Ask out loud" : voice === "writing" ? "Writing down what you said" : "Stop listening"}>
              {voice === "listening" ? <Square className="ask-box-stop" size={12} aria-hidden="true" /> : <Mic size={18} strokeWidth={1.75} aria-hidden="true" />}
            </button>
          )}
          <input
            ref={field}
            type="text"
            data-spoken={spoken || undefined}
            onAnimationEnd={() => setSpoken(false)}
            value={question}
            onChange={event => { setQuestion(event.target.value); setSuggested(false); setNote(""); }}
            onPointerDown={suggest}
            onKeyDown={fieldKey}
            onFocus={() => setFolded(false)}
            onBlur={event => { if (suggested && !event.relatedTarget) clear(); }}
            aria-label="Ask about Isaac’s work"
            maxLength={500}
            autoComplete="off"
            enterKeyHint="send"
          />
          {!question && <span className="ask-box-prompt" aria-hidden="true"><span key={prompt}>{prompt}</span></span>}
          {suggested && <button type="button" className="ask-box-clear" aria-label="Clear the question" onPointerDown={event => event.preventDefault()} onClick={() => { clear(); field.current?.focus({ preventScroll: true }); }}><X size={16} strokeWidth={1.75} aria-hidden="true" /></button>}
          {canSpeak && <VoiceWave stage={voice} voice={sounding} />}
          <button type="submit" disabled={busy || !question.trim()} aria-label="Send">
            <ArrowUp size={18} aria-hidden="true" />
          </button>
        </form>
      </div>
      <p className="ask-box-note" role="alert">{note}</p>
      <span className="sr-only" role="status">{voice === "asking" ? "Allow the microphone." : voice === "listening" ? "Listening. Pause to finish." : voice === "writing" ? "Writing that down." : ""}</span>
      {thread.length > 0 && <div className="ask-thread" data-folded={folded || undefined}>
        <div ref={scroller} className="ask-thread-scroll" data-above={above || undefined} data-below={below || undefined} onScroll={measure}>
          <div role="log" aria-label="Conversation" aria-busy={busy}>
            <p className="ask-time"><b>Today</b> {hour(thread[0].at)}</p>
            {thread.map((message, index) => {
              const next = thread[index + 1];
              const { state } = message;
              return (
                <div key={message.id} className="ask-row" data-from={message.from} data-old={old.has(message.id) || undefined} data-tapped={message.tapback && "" } data-leaving={message.leaving || undefined} data-first={thread[index - 1]?.from !== message.from || undefined}>
                  <div>
                    <span className="sr-only">{message.from === "visitor" ? "You: " : ""}</span>
                    <Bubble message={message} last={next?.from !== message.from} onWrite={() => bringLetter("form", message.id)} departure={departure.current?.id === message.id ? departure.current : undefined}
                      letter={message.letter === "form" && <ContactCard draft={letter} onSent={(text, email, from) => void letterSent(message.id, text, email, from)} />} />
                    {message.from === "visitor" && <div className="ask-state" data-shown={state === "failed" || (state === "delivered" || state === "read") && message.id === lastSent || undefined}>
                      <div>{state === "failed" ? <><span>Not delivered</span> <button type="button" disabled={busy} onClick={() => retry(message)}>Try again</button></> : <span key={state}>{state === "read" && message.readAt ? <><b>Read</b> {hour(message.readAt)}</> : "Delivered"}</span>}</div>
                    </div>}
                    <time className="ask-at" aria-hidden="true">{hour(message.at)}</time>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
        <button type="button" className="ask-fold" aria-label="Put the conversation away" onClick={() => setFolded(true)}><X size={16} aria-hidden="true" /></button>
      </div>}
    </section>
  );
}
