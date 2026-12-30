import { type FormEvent, type KeyboardEvent, type ReactNode, useEffect, useLayoutEffect, useRef, useState } from "react";
import { ArrowUp, Heart, Mic, Square, ThumbsUp, X } from "lucide-react";
import { useKeyboardLift } from "@/hooks/useKeyboardLift";
import { useMotionPreference } from "@/hooks/useMotionPreference";
import { useTimesDrag } from "@/hooks/useTimesDrag";
import { askSiteAssistant, type LinkPreview, MAX_CHAT_USER_MESSAGES, sendContactNote, type Tapback } from "@/lib/chatClient";
import { flyIn, type Spot, throwConfetti } from "@/lib/chatMotion";
import { answerNote, changeNote, mailNote, movesOn, NOTE_HINTS, type NoteDraft, startNote, STOPPED } from "@/lib/noteToIsaac";
import { listen, type Sound, VoiceError, voiceSupported, type VoiceProblem } from "@/lib/voice";
import LinkCard from "@/components/LinkCard";
import VoiceNote from "@/components/VoiceNote";
import VoiceWave, { type Voice, type VoiceStage } from "@/components/VoiceWave";
import "./ask-box.css";

/** What can be tapped under the newest message. */
type Choices = "offer" | "stop" | "review" | "change" | "failed";
interface Message {
  id: number;
  from: "visitor" | "site";
  /** Empty while the reply is being written. */
  text?: string;
  /** A page to read next, sent as its own message. */
  card?: LinkPreview;
  choices?: Choices;
  /** The note to Isaac, to look over before it goes. */
  letter?: Pick<NoteDraft, "name" | "email" | "message">;
  /** Said out loud, so it can be played back. */
  sound?: Sound;
  /** The chat's reaction to it. */
  tapback?: Tapback;
  /** Written to Isaac, not to the chat, so it never goes to the AI. */
  personal?: boolean;
  state?: "sent" | "delivered" | "read" | "failed";
  at: number;
  /** On its way out. */
  leaving?: boolean;
}

/** The message lands, is delivered, then read, then the dots appear, then the reply. Fast replies still take this long, so nothing flashes by. */
const DELIVERED_AFTER = 380;
const READ_AFTER = 1250;
const DOTS_AFTER = 1500;
const REPLY_AFTER = 2150;
/** Questions about a note need no thinking over. */
const BRISK = .7;
/** A longer reply takes a little longer to type. */
const typing = (text: string) => REPLY_AFTER + Math.min(500, text.length * 5);
/** Long enough to have read the first text before the second arrives. */
const breath = (text: string) => 700 + Math.min(700, text.length * 7);
const LINK_AFTER = 700;
const LEAVE = 240;
/** How far to scroll before a fade is fully there. */
const FADE_OVER = 32;
const wait = (time: number) => new Promise(resolve => window.setTimeout(resolve, time));
const hour = (time: number) => new Date(time).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
const CONGRATS = /\bcongrat|\bmazel tov\b/i;

/** The conversation outlives the page, so opening a card doesn't end it. It is gone when the tab is. */
let kept: { thread: Message[]; count: number; draft: NoteDraft | null } = { thread: [], count: 0, draft: null };
export const forgetConversation = () => { kept = { thread: [], count: 0, draft: null }; };
const settled = (thread: Message[]) => thread.filter(message => !message.leaving && (message.from === "visitor" || message.text || message.card))
  .map((message, index, all) => message.from === "visitor" && !message.personal && all[index + 1]?.from !== "site" ? { ...message, state: "failed" as const } : message);

/** What was said so far, one turn each, ending with what still needs an answer. A reply sent as two texts is one reply, and so are two quick messages in a row. */
const turnsOf = (thread: Message[]) => {
  const turns: Array<{ role: "user" | "assistant"; content: string }> = [];
  for (const { from, text, personal, state } of thread) {
    if (!text || personal || state === "failed") continue;
    const role = from === "visitor" ? "user" : "assistant";
    const last = turns[turns.length - 1];
    if (last?.role === role) last.content += `${role === "user" ? "\n" : " "}${text}`;
    else if (last || role === "user") turns.push({ role, content: text });
  }
  return turns.slice(-(2 * MAX_CHAT_USER_MESSAGES - 1));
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
  heart: ["The chat loved this", <Heart key="heart" size={12} fill="currentColor" strokeWidth={0} />],
  like: ["The chat liked this", <ThumbsUp key="like" size={12} fill="currentColor" strokeWidth={0} />],
  haha: ["The chat laughed at this", <b key="haha">HA<br />HA</b>],
  wow: ["The chat was surprised by this", <b key="wow" data-big="">!!</b>],
};

/** What the visitor said, shaped like a text message in the box's own grey, with a tail on the last of a run. It is only ever as wide as its longest line. */
function Said({ message, from, last }: { message: Message; from?: Spot; last: boolean }) {
  const reduced = useMotionPreference();
  const bubble = useRef<HTMLDivElement>(null);
  const words = useRef<HTMLParagraphElement>(null);
  useLayoutEffect(() => {
    const element = words.current;
    if (!element) return;
    let room = 0;
    const hug = () => {
      element.style.width = "";
      const range = document.createRange();
      range.selectNodeContents(element);
      const lines = [...range.getClientRects?.() ?? []];
      if (!lines.length) return;
      const { paddingLeft, paddingRight } = getComputedStyle(element);
      element.style.width = `${Math.ceil(Math.max(...lines.map(line => line.right)) - Math.min(...lines.map(line => line.left)) + parseFloat(paddingLeft) + parseFloat(paddingRight) + .5)}px`;
    };
    hug();
    void document.fonts?.ready.then(hug);
    const thread = element.closest(".ask-thread-scroll");
    if (!thread || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(([entry]) => { if (Math.abs(entry.contentRect.width - room) > 1) { room = entry.contentRect.width; hug(); } });
    observer.observe(thread);
    return () => observer.disconnect();
  }, []);
  useLayoutEffect(() => {
    if (from && !reduced && bubble.current) return flyIn(bubble.current, from);
    // A message leaves once, when it first appears.
  }, []);
  return (
    <div ref={bubble} className="ask-bubble" data-tail={last || undefined}>
      {message.sound && <VoiceNote sound={message.sound} />}
      <p ref={words} data-said={message.sound && ""}>{message.text}</p>
      {message.tapback && <span className="ask-tapback" role="img" aria-label={TAPBACKS[message.tapback][0]}>{TAPBACKS[message.tapback][1]}</span>}
    </div>
  );
}

/** A reply is only words on the page. They fade in where the dots were, while the room for them opens. */
function Reply({ message }: { message: Message }) {
  const reduced = useMotionPreference();
  const reply = useRef<HTMLDivElement>(null);
  const height = useRef<number>();
  const { text, card, letter } = message;
  const [waited] = useState(!text && !card);
  useLayoutEffect(() => {
    const element = reply.current;
    if (!element) return;
    const before = height.current;
    height.current = element.offsetHeight;
    if (!text || before === undefined || reduced || !element.animate) return;
    element.dataset.growing = "";
    const grow = element.animate([{ height: `${before}px` }, { height: `${height.current}px` }], { duration: 420, easing: "cubic-bezier(.2, .78, .22, 1)" });
    element.querySelector(".ask-words")?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 420, easing: "cubic-bezier(.45, 0, .2, 1)" });
    const rest = () => { delete element.dataset.growing; };
    grow.onfinish = rest;
    return () => { grow.cancel(); rest(); };
  }, [text, reduced]);
  return (
    <div ref={reply} className="ask-reply">
      {card ? <LinkCard card={card} /> : text && <div className="ask-words">
        <p>{withAddresses(text)}</p>
        {letter && <div className="ask-letter"><p>{letter.message}</p><p>{letter.name}, {letter.email}</p></div>}
      </div>}
      {waited && <span className="ask-dots" data-done={text && "" } {...(text ? { "aria-hidden": true } : { role: "img", "aria-label": "Writing a reply" })}><i /><i /><i /></span>}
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
  /** A note to Isaac that is being written, one answer at a time. */
  const [draft, setDraft] = useState<NoteDraft | null>(() => kept.draft);
  const sounding = useRef<Voice>({ level: 0, tone: [0, 0, 0] });
  const [note, setNote] = useState("");
  const [canSpeak] = useState(voiceSupported);
  const recording = useRef<ReturnType<typeof listen> | null>(null);
  const field = useRef<HTMLTextAreaElement>(null);
  useKeyboardLift(field);
  const count = useRef(kept.count);
  const scroller = useRef<HTMLDivElement>(null);
  useTimesDrag(scroller, thread.length > 0);
  const mounted = useRef(true);
  const latest = useRef(thread);
  latest.current = thread;
  const writing = useRef(draft);
  writing.current = draft;
  /** Where the newest message was typed, so it can lift out of there. */
  const departure = useRef<{ id: number; from: Spot }>();
  /** The last thing said out loud, until it is sent or changed. */
  const said = useRef<{ text: string; sound: Sound } | null>(null);

  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; recording.current?.cancel(); kept = { thread: settled(latest.current), count: count.current, draft: writing.current?.step === "sending" ? { ...writing.current, step: "review" } : writing.current }; };
  }, []);

  const change = (id: number, next: Partial<Message>) => setThread(messages => messages.map(message => message.id === id ? { ...message, ...next } : message));

  const add = (message: Omit<Message, "id" | "at">) => {
    const id = count.current += 1;
    setThread(messages => [...messages, { ...message, id, at: Date.now() }]);
    return id;
  };
  const toEnd = () => { if (scroller.current) scroller.current.scrollTop = 0; };

  /** The chat's own next line: the dots, then the words. */
  const say = async (after: number, message: Omit<Message, "id" | "at" | "from">, meanwhile?: Promise<unknown>) => {
    const reply = add({ from: "site", personal: true });
    await Promise.all([wait(after), meanwhile]);
    if (mounted.current) change(reply, { ...message, at: Date.now() });
  };
  const choicesFor = (next: NoteDraft | null): Choices | undefined => !next ? undefined : next.step === "review" ? "review" : next.step === "change" ? "change" : "stop";
  /** Shows a new line and moves the note along with it. Changing something puts it back in the box. */
  const nextLine = async (next: NoteDraft | null, line: string, after = 620) => {
    setBusy(true);
    await say(after, { text: line, choices: choicesFor(next), letter: next?.step === "review" ? { name: next.name, email: next.email, message: next.message } : undefined });
    if (!mounted.current) return;
    setDraft(next);
    if (next?.editing) setQuestion(next[next.step as "name" | "email" | "message"]);
    setBusy(false);
    if (window.matchMedia?.("(hover: hover)")?.matches) field.current?.focus({ preventScroll: true });
  };
  const mail = async (note: NoteDraft) => {
    setBusy(true);
    setDraft({ ...note, step: "sending" });
    let sent = true;
    const going = sendContactNote({ name: note.name, email: note.email, message: note.message, website: "", id: note.id, took: Date.now() - note.since }).catch(() => { sent = false; });
    const reply = add({ from: "site", personal: true });
    await Promise.all([going, wait(900)]);
    if (!mounted.current) return;
    change(reply, sent ? { text: `Sent. When Isaac writes back, it’ll come to ${note.email}.`, at: Date.now() } : { text: "That didn’t send, but your note is safe here.", choices: "failed", at: Date.now() });
    setDraft(sent ? null : { ...note, step: "review" });
    setBusy(false);
  };
  /** Tapping a choice does what typing it would, without a message of its own. */
  const choose = (pick: "write" | "stop" | "send" | "edit" | "name" | "email" | "message") => {
    if (busy) return;
    toEnd();
    const note = writing.current;
    if (pick === "write") { const next = startNote(); void nextLine(next, "Happy to pass that on. What’s your name?"); return; }
    if (!note) return;
    if (pick === "stop") void nextLine(null, STOPPED);
    else if (pick === "send") void mail(note);
    else if (pick === "edit") void nextLine({ ...note, step: "change" }, "What should change?");
    else { const { draft: next, say: line } = changeNote(note, pick); void nextLine(next, line); }
  };
  const answer = async (id: number, note: NoteDraft, text: string) => {
    setBusy(true);
    const { draft: next, say: line, send: go } = answerNote(note, text);
    await wait(DELIVERED_AFTER * BRISK);
    if (!mounted.current) return;
    change(id, { state: "delivered" });
    await wait((READ_AFTER - DELIVERED_AFTER) * BRISK);
    if (!mounted.current) return;
    change(id, { state: "read" });
    await wait((DOTS_AFTER - READ_AFTER) * BRISK);
    if (!mounted.current) return;
    if (go) void mail(note); else void nextLine(next, line);
  };

  /** The reply being waited for. Saying something else in the meantime lets go of it, and the next one answers both. */
  const run = useRef({ number: 0, reply: 0 });
  /** A note's next question can't be skipped, so words sent too early wait for it. */
  const early = useRef(false);
  const send = async (id: number, said: Message[]) => {
    const { number } = run.current = { number: run.current.number + 1, reply: count.current += 1 };
    const { reply } = run.current;
    const over = () => !mounted.current || run.current.number !== number;
    setBusy(true);
    const sent = Date.now();
    const until = (time: number) => wait(time - (Date.now() - sent));
    window.setTimeout(() => change(id, { state: "delivered" }), DELIVERED_AFTER);
    const timers = [
      window.setTimeout(() => change(id, { state: "read" }), READ_AFTER),
      window.setTimeout(() => { if (!over()) setThread(messages => [...messages, { id: reply, from: "site", at: Date.now() }]); }, DOTS_AFTER),
    ];
    try {
      // Follow-ups make sense only with what came before, up to what the server accepts.
      const result = await askSiteAssistant(turnsOf(said), undefined, { brief: true, about });
      if (over()) return;
      if (result.contact === "form") {
        // They want to write to Isaac, so the reply is simply the first question.
        await until(REPLY_AFTER);
        if (over()) return;
        change(reply, { text: "Happy to pass that on. What’s your name?", choices: "stop", personal: true, at: Date.now() });
        setDraft(startNote());
        setBusy(false);
        return;
      }
      const parts = (result.parts?.length ? result.parts : [result.message ?? ""]).map(part => part.replace(/\s+/g, " ").trim());
      const justReacted = said.filter(message => message.from === "visitor").slice(-2, -1)[0]?.tapback;
      if (result.reaction && result.reaction !== justReacted) {
        await until(READ_AFTER + 120);
        if (over()) return;
        change(id, { tapback: result.reaction });
      }
      await until(typing(parts[0]));
      if (over()) return;
      change(reply, { text: parts[0], at: Date.now() });
      let newest = reply;
      for (const part of parts.slice(1)) {
        await wait(breath(parts[0]));
        if (over()) return;
        newest = add({ from: "site", text: part });
      }
      for (const card of result.previews?.slice(0, 2) ?? []) {
        await wait(LINK_AFTER);
        if (over()) return;
        newest = add({ from: "site", card });
      }
      if (result.contact === "offer") {
        await wait(LINK_AFTER);
        if (over()) return;
        change(newest, { choices: "offer" });
      }
    } catch {
      await until(DOTS_AFTER + 500);
      if (over()) return;
      timers.forEach(window.clearTimeout);
      change(id, { state: "failed" });
      await drop(reply);
      if (over()) return;
    }
    setBusy(false);
  };
  /** Takes back a line that never got its words. */
  const drop = async (id: number) => {
    setThread(messages => messages.map(message => message.id === id && !message.text ? { ...message, leaving: true } : message));
    await wait(LEAVE);
    if (mounted.current) setThread(messages => messages.filter(message => message.id !== id || message.text));
  };

  const ask = (text: string) => {
    const content = text.trim();
    if (!content) return;
    if (busy && draft) { early.current = true; return; }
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
    // The words leave from exactly where they were typed: the bubble's own margin starts that far to the left.
    departure.current = box && { id, from: { left: box.left - 12, top: box.top, width: box.width, height: box.height } };
    const note = draft && !movesOn(draft.step, content) ? draft : null;
    if (draft && !note) setDraft(null);
    if (busy) void drop(run.current.reply);
    const next: Message[] = [...latest.current, { id, from: "visitor", text: content, state: "sent", sound, personal: note ? true : undefined, at: Date.now() }];
    setThread(next);
    toEnd();
    if (note) { void answer(id, note, content); return; }
    if (CONGRATS.test(content) && !reduced) window.setTimeout(throwConfetti, 520);
    void send(id, next);
  };
  useEffect(() => {
    if (busy || !early.current) return;
    early.current = false;
    ask(question);
  }, [busy]);
  const retry = (message: Message) => {
    if (busy) return;
    // It goes again as the newest message, the way Messages does it.
    const next: Message[] = [...thread.filter(({ id }) => id !== message.id), { ...message, state: "sent", at: Date.now() }];
    setThread(next);
    void send(message.id, next);
  };

  /** Before anything is said, clicking the empty box turns its prompt into the question behind it. Typed words are never touched. */
  const suggest = () => {
    if (question || voice !== "off" || document.activeElement === field.current || thread.length) return;
    setQuestion(starter);
    setSuggested(true);
    setSpoken(true);
  };
  const clear = () => { setQuestion(""); setSuggested(false); };
  // All of it is selected, so typing replaces it and Send sends it.
  useLayoutEffect(() => {
    const input = field.current;
    if (suggested && input) requestAnimationFrame(() => input.select());
  }, [suggested]);
  // The box grows with what is written, up to five lines, and closes again as it leaves.
  useLayoutEffect(() => {
    const input = field.current;
    if (!input) return;
    const fit = () => {
      const before = input.offsetHeight;
      input.style.transition = "none";
      input.style.height = "";
      const line = input.offsetHeight;
      const tall = question ? Math.min(input.scrollHeight, line + 4 * 24) : line;
      input.style.overflowY = input.scrollHeight > tall + 1 && question ? "auto" : "hidden";
      input.style.height = `${before}px`;
      void input.offsetHeight;
      input.style.transition = "";
      input.style.height = tall > line + 1 ? `${tall}px` : `${line}px`;
    };
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, [question]);
  const fieldKey = (event: KeyboardEvent) => {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) { event.preventDefault(); ask(question); return; }
    // Untouched, the whole question goes at once.
    if (suggested && (event.key === "Backspace" || event.key === "Escape")) { event.preventDefault(); event.stopPropagation(); clear(); }
  };
  /** Each fade deepens with how much there is past its edge, so it comes and goes with the scroll instead of switching on. */
  const measure = () => {
    const element = scroller.current;
    if (!element) return;
    const under = -element.scrollTop;
    const over = element.scrollHeight - element.clientHeight - under;
    element.style.setProperty("--fade-foot", `${1 - Math.min(1, Math.max(0, under) / FADE_OVER)}`);
    element.style.setProperty("--fade-top", `${1 - Math.min(1, Math.max(0, over) / FADE_OVER)}`);
    element.toggleAttribute("data-back", under > FADE_OVER);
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
  const lastSaid = thread.reduce((last, message, index) => message.from === "visitor" && thread[index - 1]?.from !== "visitor" ? index : last, -1);
  const last = thread[thread.length - 1];
  // Once a conversation starts, the prompt stops changing with the page.
  const hint = draft ? NOTE_HINTS[draft.step] ?? "Send it, or edit it" : thread.length ? "Ask anything" : prompt;
  const step = draft?.step;
  const active = busy || voice !== "off" || Boolean(note) || Boolean(question) || thread.length > 0;

  return (
    <section className="ask-box" data-active={active || undefined} aria-label="Ask about Isaac">
      <div className="ask-box-card">
        <form className="ask-box-form" data-voice={voice} data-mic={canSpeak || undefined} data-talking={thread.length > 0 || undefined} data-busy={busy || undefined} onSubmit={submit}>
          {canSpeak && (
            <button type="button" className="ask-box-mic" data-voice={voice} disabled={voice === "writing"} onClick={() => void speak()}
              aria-label={voice === "off" ? "Ask out loud" : voice === "writing" ? "Writing down what you said" : "Stop listening"}>
              {voice === "listening" ? <Square className="ask-box-stop" size={12} aria-hidden="true" /> : <Mic size={18} strokeWidth={1.75} aria-hidden="true" />}
            </button>
          )}
          <textarea
            ref={field}
            rows={1}
            data-spoken={spoken || undefined}
            onAnimationEnd={() => setSpoken(false)}
            value={question}
            onChange={event => { setQuestion(event.target.value); setSuggested(false); setNote(""); }}
            onPointerDown={suggest}
            onKeyDown={fieldKey}
            onFocus={() => setFolded(false)}
            onBlur={event => { if (suggested && !event.relatedTarget) clear(); }}
            aria-label={step && NOTE_HINTS[step] || "Ask about Isaac’s work"}
            maxLength={step === "message" ? 4000 : 500}
            autoComplete={step === "name" ? "name" : step === "email" ? "email" : "off"}
            inputMode={step === "email" ? "email" : undefined}
            autoCapitalize={step === "email" ? "none" : undefined}
            enterKeyHint="send"
          />
          {!question && <span className="ask-box-prompt" aria-hidden="true"><span key={hint}>{hint}</span></span>}
          {suggested && <button type="button" className="ask-box-clear" aria-label="Clear the question" onPointerDown={event => event.preventDefault()} onClick={() => { clear(); field.current?.focus({ preventScroll: true }); }}><X size={16} strokeWidth={1.75} aria-hidden="true" /></button>}
          {canSpeak && <VoiceWave stage={voice} voice={sounding} />}
          <button type="submit" disabled={!question.trim()} aria-label="Send">
            <ArrowUp size={18} aria-hidden="true" />
          </button>
        </form>
      </div>
      <p className="ask-box-note" role="alert">{note}</p>
      <span className="sr-only" role="status">{voice === "asking" ? "Allow the microphone." : voice === "listening" ? "Listening. Pause to finish." : voice === "writing" ? "Writing that down." : ""}</span>
      {thread.length > 0 && <div className="ask-thread" data-folded={folded || undefined}>
        <div ref={scroller} className="ask-thread-scroll" onScroll={measure}>
          <div role="log" aria-label="Conversation" aria-busy={busy}>
            {thread.map((message, index) => {
              const { state, choices } = message;
              const open = choices && message === last && !busy;
              return (
                <div key={message.id} className="ask-row" data-from={message.from} data-old={old.has(message.id) || undefined} data-past={index < lastSaid || undefined} data-tapped={message.tapback && "" } data-leaving={message.leaving || undefined} data-first={thread[index - 1]?.from !== message.from || undefined}>
                  <div>
                    <span className="sr-only">{message.from === "visitor" ? "You: " : ""}</span>
                    {message.from === "visitor" ? <Said message={message} last={thread[index + 1]?.from !== "visitor"} from={departure.current?.id === message.id ? departure.current.from : undefined} /> : <Reply message={message} />}
                    {choices && <div className="ask-choices" data-shown={open || undefined} {...(!open ? { inert: "" } : {})}><div>
                      {choices === "offer" ? <button type="button" onClick={() => choose("write")}>Write to Isaac</button>
                        : choices === "change" ? <><button type="button" onClick={() => choose("name")}>Name</button><button type="button" onClick={() => choose("email")}>Email</button><button type="button" onClick={() => choose("message")}>Message</button></>
                        : choices === "stop" ? <button type="button" data-quiet="" onClick={() => choose("stop")}>Never mind</button>
                        : <>
                          <button type="button" onClick={() => choose("send")}>{choices === "failed" ? "Try again" : "Send"}</button>
                          {choices === "failed" && draft ? <a href={mailNote(draft)}>Use your own email</a> : <button type="button" onClick={() => choose("edit")}>Edit</button>}
                          <button type="button" data-quiet="" onClick={() => choose("stop")}>Never mind</button>
                        </>}
                    </div></div>}
                    {message.from === "visitor" && <div className="ask-state" data-shown={state === "failed" || (state === "delivered" || state === "read") && message.id === lastSent || undefined}>
                      <div>{state === "failed" ? <p><span>Not delivered</span> <button type="button" disabled={busy} onClick={() => retry(message)}>Try again</button></p>
                        : <p data-state={state}><span aria-hidden={state === "read" || undefined}>Delivered</span><span aria-hidden={state !== "read" || undefined}>Read</span></p>}</div>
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
