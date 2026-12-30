import { type FormEvent, useEffect, useLayoutEffect, useRef, useState } from "react";
import { ArrowRight, ArrowUp, Mic, Square, X } from "lucide-react";
import { Link } from "react-router-dom";
import { useMotionPreference } from "@/hooks/useMotionPreference";
import { askSiteAssistant, MAX_CHAT_USER_MESSAGES } from "@/lib/chatClient";
import { listen, VoiceError, voiceSupported, type VoiceProblem } from "@/lib/voice";
import VoiceWave, { type Voice, type VoiceStage } from "@/components/VoiceWave";
import "./ask-box.css";

interface Message {
  id: number;
  from: "visitor" | "site";
  /** Empty while the reply is being written. */
  text?: string;
  /** A page to read next, sent as its own message. */
  link?: string;
  state?: "sent" | "delivered" | "failed";
  /** On its way out. */
  leaving?: boolean;
}

/** The message lands, then the dots appear, then the reply. Fast replies still take this long, so nothing flashes by. */
const DOTS_AFTER = 500;
const REPLY_AFTER = 1300;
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

/** One side of the conversation. The dots grow into the reply that replaces them. */
function Bubble({ message, last }: { message: Message; last: boolean }) {
  const reduced = useMotionPreference();
  const bubble = useRef<HTMLDivElement>(null);
  const size = useRef<{ width: number; height: number } | null>(null);
  const { text, link } = message;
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
    <div ref={bubble} className="ask-bubble" data-tail={last || undefined} data-writing={!text && !link || undefined}>
      {link ? <Link to={link}>Read more <ArrowRight size={16} aria-hidden="true" /></Link>
        : text ? <p>{text}</p>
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
}

export default function AskBox({ about, prompt = "Ask about Isaac’s work" }: AskBoxProps) {
  const [question, setQuestion] = useState("");
  const [thread, setThread] = useState<Message[]>([]);
  const [started, setStarted] = useState("");
  /** On a phone the thread covers the page, so it can be put away. */
  const [folded, setFolded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [keyboard, setKeyboard] = useState(false);
  const [voice, setVoice] = useState<VoiceStage>("off");
  const [spoken, setSpoken] = useState(false);
  const sounding = useRef<Voice>({ level: 0, tone: [0, 0, 0] });
  const [note, setNote] = useState("");
  const [canSpeak] = useState(voiceSupported);
  const recording = useRef<ReturnType<typeof listen> | null>(null);
  const field = useRef<HTMLInputElement>(null);
  const pressed = useRef(false);
  const count = useRef(0);
  const scroller = useRef<HTMLDivElement>(null);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; recording.current?.cancel(); };
  }, []);

  const change = (id: number, next: Partial<Message>) => setThread(messages => messages.map(message => message.id === id ? { ...message, ...next } : message));

  const send = async (id: number, content: string, earlier: Message[]) => {
    setBusy(true);
    const reply = count.current += 1;
    const sent = Date.now();
    // Follow-ups make sense only with what came before, up to what the server accepts.
    const answered = earlier.filter((message, index) => message.text && (message.from === "site" || earlier[index + 1]?.from === "site"));
    const history = answered.slice(-2 * (MAX_CHAT_USER_MESSAGES - 1)).map(message => ({ role: message.from === "visitor" ? "user" as const : "assistant" as const, content: message.text! }));
    const dots = window.setTimeout(() => {
      if (mounted.current) setThread(messages => [...messages.map(message => message.id === id ? { ...message, state: "delivered" as const } : message), { id: reply, from: "site" }]);
    }, DOTS_AFTER);
    try {
      const result = await askSiteAssistant([...history, { role: "user", content }], undefined, { brief: true, about });
      await wait(REPLY_AFTER - (Date.now() - sent));
      if (!mounted.current) return;
      change(reply, { text: (result.message ?? "").replace(/\s+/g, " ").trim() });
      const link = result.sources?.find(source => source.url?.startsWith("/"))?.url;
      if (link) {
        await wait(LINK_AFTER);
        if (!mounted.current) return;
        setThread(messages => [...messages, { id: count.current += 1, from: "site", link }]);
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
      if (window.matchMedia("(hover: hover)").matches) { pressed.current = true; field.current?.focus({ preventScroll: true }); }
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
        <form className={`ask-box-form${keyboard ? " is-keyboard" : ""}`} data-voice={voice} onSubmit={submit}
          onPointerDown={() => { pressed.current = true; setKeyboard(false); }}
          onFocus={event => {
            // Browsers treat a clicked text field as keyboard focus, so tell the two apart here.
            if (event.target instanceof HTMLInputElement && !pressed.current) setKeyboard(true);
            pressed.current = false;
          }}
          onBlur={() => { pressed.current = false; setKeyboard(false); }}>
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
            onChange={event => { setQuestion(event.target.value); setNote(""); }}
            onFocus={() => setFolded(false)}
            aria-label="Ask about Isaac’s work"
            maxLength={500}
            autoComplete="off"
            enterKeyHint="send"
          />
          {!question && <span className="ask-box-prompt" aria-hidden="true"><span key={prompt}>{prompt}</span></span>}
          {canSpeak && <VoiceWave stage={voice} voice={sounding} />}
          <button type="submit" disabled={busy || !question.trim()} aria-label="Send">
            <ArrowUp size={18} aria-hidden="true" />
          </button>
        </form>
      </div>
      <p className="ask-box-note" role="alert">{note}</p>
      <span className="sr-only" role="status">{voice === "asking" ? "Allow the microphone." : voice === "listening" ? "Listening. Pause to finish." : voice === "writing" ? "Writing that down." : ""}</span>
      {thread.length > 0 && <div className="ask-thread" data-folded={folded || undefined}>
        <div ref={scroller} className="ask-thread-scroll">
          <div role="log" aria-label="Conversation" aria-busy={busy}>
            <p className="ask-time"><b>Today</b> {started}</p>
            {thread.map((message, index) => {
              const next = thread[index + 1];
              const { state } = message;
              return (
                <div key={message.id} className="ask-row" data-from={message.from} data-leaving={message.leaving || undefined} data-first={thread[index - 1]?.from !== message.from || undefined}>
                  <div>
                    <span className="sr-only">{message.from === "visitor" ? "You: " : ""}</span>
                    <Bubble message={message} last={next?.from !== message.from} />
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
