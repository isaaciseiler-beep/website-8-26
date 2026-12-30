import { type FormEvent, type KeyboardEvent, type ReactNode, useEffect, useLayoutEffect, useRef, useState } from "react";
import { ArrowRight, ArrowUp, Mic, Square, X } from "lucide-react";
import { Link } from "react-router-dom";
import { useKeyboardLift } from "@/hooks/useKeyboardLift";
import { useMotionPreference } from "@/hooks/useMotionPreference";
import { askSiteAssistant, MAX_CHAT_USER_MESSAGES } from "@/lib/chatClient";
import { listen, VoiceError, voiceSupported, type VoiceProblem } from "@/lib/voice";
import ContactCard from "@/components/ContactCard";
import VoiceWave, { type Voice, type VoiceStage } from "@/components/VoiceWave";
import "./ask-box.css";

interface Message {
  id: number;
  from: "visitor" | "site";
  /** Empty while the reply is being written. */
  text?: string;
  /** A page to read next, sent as its own message. */
  link?: string;
  /** The email form, or a button that brings it out. */
  letter?: "form" | "offer";
  /** Written to Isaac, not to the chat, so it never goes to the AI. */
  personal?: boolean;
  state?: "sent" | "delivered" | "failed";
  /** On its way out. */
  leaving?: boolean;
}

/** The message lands, then the dots appear, then the reply. Fast replies still take this long, so nothing flashes by. */
const DOTS_AFTER = 500;
const REPLY_AFTER = 1500;
/** A longer reply takes a little longer to type. */
const typing = (text: string) => REPLY_AFTER + Math.min(1000, text.length * 5);
const LINK_AFTER = 650;
const LEAVE = 240;
const wait = (time: number) => new Promise(resolve => window.setTimeout(resolve, time));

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

/** One side of the conversation. The dots grow into the reply that replaces them. */
function Bubble({ message, last, onWrite }: { message: Message; last: boolean; onWrite: () => void }) {
  const reduced = useMotionPreference();
  const bubble = useRef<HTMLDivElement>(null);
  const size = useRef<{ width: number; height: number } | null>(null);
  const { text, link, letter } = message;
  useLayoutEffect(() => {
    const element = bubble.current;
    if (!element) return;
    const before = size.current;
    const { offsetWidth: width, offsetHeight: height } = element;
    size.current = { width, height };
    if (!before || reduced || !element.animate) return;
    const words = element.firstElementChild as HTMLElement;
    // The words keep their final lines while the bubble opens around them.
    words.style.width = `${words.offsetWidth + 1}px`;
    const grow = element.animate([{ width: `${before.width}px`, height: `${before.height}px` }, { width: `${width}px`, height: `${height}px` }], { duration: 420, easing: "cubic-bezier(.3, 1.12, .4, 1)" });
    words.animate([{ opacity: 0 }, { opacity: 0, offset: .3 }, { opacity: 1 }], { duration: 420, easing: "ease-out" });
    grow.onfinish = () => { words.style.width = ""; };
    return () => { grow.cancel(); words.style.width = ""; };
  }, [text, reduced]);

  return (
    <div ref={bubble} className="ask-bubble" data-tail={last || undefined} data-writing={!text && !link && !letter || undefined}>
      {link ? <Link to={link}>Read more <ArrowRight size={16} aria-hidden="true" /></Link>
        : letter ? <button type="button" className="ask-write" onClick={onWrite}>Write to Isaac <ArrowRight size={16} aria-hidden="true" /></button>
        : text ? <p>{message.from === "site" ? withAddresses(text) : text}</p>
          : <span className="ask-dots" role="img" aria-label="Writing a reply"><i /><i /><i /></span>}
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
  const [thread, setThread] = useState<Message[]>([]);
  const [started, setStarted] = useState("");
  /** On a phone the thread covers the page, so it can be put away. */
  const [folded, setFolded] = useState(false);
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
  const count = useRef(0);
  const scroller = useRef<HTMLDivElement>(null);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; recording.current?.cancel(); };
  }, []);

  const change = (id: number, next: Partial<Message>) => setThread(messages => messages.map(message => message.id === id ? { ...message, ...next } : message));

  /** One form at a time, always as the newest message. */
  const bringLetter = (letter: "form" | "offer") => {
    const id = count.current += 1;
    setThread(messages => letter === "offer" && messages.some(message => message.letter === "form") ? messages : [...messages.filter(message => !message.letter), { id, from: "site", letter }]);
    if (scroller.current) scroller.current.scrollTop = 0;
  };
  const letterSent = async (form: number, message: string, email: string) => {
    const id = count.current += 1;
    const reply = count.current += 1;
    setThread(messages => messages.map(entry => entry.id === form ? { id, from: "visitor", text: message, state: "delivered", personal: true } : entry));
    await wait(DOTS_AFTER);
    if (!mounted.current) return;
    setThread(messages => [...messages, { id: reply, from: "site", personal: true }]);
    await wait(REPLY_AFTER);
    if (mounted.current) change(reply, { text: `Sent. When Isaac writes back, it’ll come to ${email}.` });
  };

  const send = async (id: number, content: string, earlier: Message[]) => {
    setBusy(true);
    const reply = count.current += 1;
    const sent = Date.now();
    // Follow-ups make sense only with what came before, up to what the server accepts.
    const spokenTo = earlier.filter(message => !message.personal);
    const answered = spokenTo.filter((message, index) => message.text && (message.from === "site" || spokenTo[index + 1]?.from === "site"));
    const history = answered.slice(-2 * (MAX_CHAT_USER_MESSAGES - 1)).map(message => ({ role: message.from === "visitor" ? "user" as const : "assistant" as const, content: message.text! }));
    const dots = window.setTimeout(() => {
      if (mounted.current) setThread(messages => [...messages.map(message => message.id === id ? { ...message, state: "delivered" as const } : message), { id: reply, from: "site" }]);
    }, DOTS_AFTER);
    try {
      const result = await askSiteAssistant([...history, { role: "user", content }], undefined, { brief: true, about });
      const text = (result.message ?? "").replace(/\s+/g, " ").trim();
      await wait(typing(text) - (Date.now() - sent));
      if (!mounted.current) return;
      change(reply, { text });
      const link = result.sources?.find(source => source.url?.startsWith("/"))?.url;
      if (link) {
        await wait(LINK_AFTER);
        if (!mounted.current) return;
        const id = count.current += 1;
        setThread(messages => [...messages, { id, from: "site", link }]);
      }
      if (result.contact) {
        await wait(LINK_AFTER);
        if (!mounted.current) return;
        bringLetter(result.contact);
      }
    } catch {
      await wait(DOTS_AFTER + 200 - (Date.now() - sent));
      window.clearTimeout(dots);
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
    setQuestion("");
    setSuggested(false);
    setNote("");
    setFolded(false);
    if (!thread.length) setStarted(new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }));
    const id = count.current += 1;
    setThread([...thread, { id, from: "visitor", text: content, state: "sent" }]);
    if (scroller.current) scroller.current.scrollTop = 0;
    void send(id, content, thread);
  };
  const retry = (message: Message) => {
    if (busy) return;
    // It goes again as the newest message, the way Messages does it.
    const earlier = thread.filter(({ id }) => id !== message.id);
    setThread([...earlier, { ...message, state: "sent" }]);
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
      const said = await session.text;
      if (!mounted.current) return;
      setSpoken(true);
      setQuestion(current => `${current.trim()} ${said}`.trim().slice(0, 500));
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
            <p className="ask-time"><b>Today</b> {started}</p>
            {thread.map((message, index) => {
              const next = thread[index + 1];
              const { state } = message;
              return (
                <div key={message.id} className="ask-row" data-from={message.from} data-leaving={message.leaving || undefined} data-first={thread[index - 1]?.from !== message.from || undefined}>
                  <div>
                    <span className="sr-only">{message.from === "visitor" ? "You: " : ""}</span>
                    {message.letter === "form" ? <ContactCard onSent={(text, email) => void letterSent(message.id, text, email)} />
                      : <Bubble message={message} last={next?.from !== message.from} onWrite={() => bringLetter("form")} />}
                    {message.from === "visitor" && <div className="ask-state" data-shown={state === "failed" || state === "delivered" && message.id === lastSent || undefined}>
                      <div>{state === "failed" ? <><span>Not delivered</span> <button type="button" disabled={busy} onClick={() => retry(message)}>Try again</button></> : <span>Delivered</span>}</div>
                    </div>}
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
