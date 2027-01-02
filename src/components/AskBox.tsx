import { type FormEvent, type KeyboardEvent, type ReactNode, useContext, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { ArrowUp, Heart, Mic, Square, ThumbsUp } from "lucide-react";
import { type Takeoff, useGlide } from "@/hooks/useGlide";
import { chatInHistory, useBackCloses } from "@/hooks/useBackCloses";
import { useChatSheet } from "@/hooks/useChatSheet";
import { useKeyboardLift } from "@/hooks/useKeyboardLift";
import { useMotionPreference } from "@/hooks/useMotionPreference";
import { phoneLayout, usePhoneLayout } from "@/hooks/usePhoneLayout";
import { askSiteAssistant, type LinkPreview, MAX_TEXTS, notesCanSend, sendContactNote, type Tapback } from "@/lib/chatClient";
import { throwConfetti } from "@/lib/chatMotion";
import { answerNote, BY_EMAIL, CHANGE, mailNote, movesOn, NOTE_HINTS, type NoteDraft, OWN_MAIL, startNote, STOPPED } from "@/lib/noteToIsaac";
import { listen, type Sound, VoiceError, voiceSupported, type VoiceProblem } from "@/lib/voice";
import { askLocalAssistant, holdSwitch, lookForLocal, mindNow, type News, toldNews, useChatMind } from "@/lib/chatMind";
import { useIsMobile } from "@/hooks/use-mobile";
import { TerminalContext } from "@/lib/siteChrome";
import { isSiteOverlayOpen } from "@/lib/siteOverlay";
import { setupAsked, type SetupReply, tileReply } from "@/lib/siteSetup";
import TerminalPane from "@/components/TerminalPane";
import { ROWS } from "@/lib/suggestionPlace";
import { countQuestion } from "@/lib/visits";
import { followUp, followUps } from "@/lib/followUp";
import { namedAnswer, typedAnswer } from "@/lib/suggestions";
import Suggestions, { type SuggestionSet } from "@/components/Suggestions";
import SetupLine from "@/components/SetupLine";
import { Paragraphs, Rows } from "@/components/AboutText";
import { type Ready, readyFor } from "@/lib/aboutTalk";
import type { Line } from "@/lib/resume";
import { type LiveName, liveNow, loadLive } from "@/lib/live";
import CookieNote from "@/components/CookieNote";
import CornerClose from "@/components/CornerClose";
import LinkCard from "@/components/LinkCard";
import MindPane, { MindButton, MindSwitch } from "@/components/MindPane";
import VoiceNote from "@/components/VoiceNote";
import VoiceWave, { type VoiceStage } from "@/components/VoiceWave";
import "./ask-box.css";

/** What can be tapped under the newest message. */
type Choices = "offer" | "mail" | "review" | "failed";
interface Message {
  id: number;
  from: "visitor" | "site";
  /** Empty while the reply is being written. */
  text?: string;
  /** A page to read next, under the words. */
  card?: LinkPreview;
  choices?: Choices;
  /** Something to copy, in fixed words that never came from the AI. */
  setup?: SetupReply;
  /** Part of the exchange a Terminal tile started. */
  tile?: string;
  /** How a written answer shows when it is more than one line of words. `text` still says all of it. */
  paragraphs?: string[];
  rows?: Line[];
  /** Something to touch under the words. */
  view?: LiveName;
  /** The written question this answers. */
  asked?: string;
  /** What it starts at. */
  pick?: string;
  /** Here when the page opened, so the visitor never asked it. */
  given?: boolean;
  /** The note to Isaac, to look over before it goes. */
  letter?: Pick<NoteDraft, "name" | "email" | "message">;
  /** Said out loud, so it can be played back. */
  sound?: Sound;
  /** The chat's reaction to it. */
  tapback?: Tapback;
  /** Written to Isaac, not to the chat, so it never goes to the AI. */
  personal?: boolean;
  /** Said while the chat ran on the visitor's computer, so it never goes to the hosted one. */
  local?: boolean;
  /** Said by the chat about itself, unasked. It is no part of the conversation: nothing follows from it, and no AI sees it. */
  aside?: boolean;
  /** The one time it offers to move onto this computer. The card goes once that is settled. */
  asks?: boolean;
  state?: "delivered" | "read" | "failed";
  at: number;
  /** On its way out. */
  leaving?: boolean;
}

/** Every message goes the same calm way: it lands, says Delivered long enough to read, then Read, then the dots, then the answer. */
const READ_AFTER = 900;
const DOTS_AFTER = 1050;
/** Every answer has the dots first, for at least this long. A slower one keeps them until it is there. */
const DOTS_STAY = 700;
/** Two texts are two arrivals. */
const SECOND_AFTER = 400;
const LEAVE = 160;
/** The answer is read before the chat brings up anything of its own. */
const OFFER_AFTER = 1100;
/** Long enough to see the switch go over. */
const SETTLE = 700;
const OFFER = "Want to chat privately? I can run on your computer after a quick download.";
/** Nothing to download: the browser has it, or an earlier visit does. */
const OFFER_READY = "Want to chat privately? I can run on your computer.";
const NEWS: Record<News, (size?: string) => string> = {
  downloading: size => `Downloading${size ? `, ${size}` : ""}. We will let you know when it is complete.`,
  complete: () => "It’s complete. I’m on your computer now.",
  failed: () => "That didn’t work, so I’m still in the cloud.",
};
/** It asks once, not on every visit. */
const OFFERED = "chat-offered";
const wasOffered = () => { try { return localStorage.getItem(OFFERED) !== null; } catch { return false; } };
const nowOffered = () => { try { localStorage.setItem(OFFERED, "1"); } catch { /* It may ask again next time. */ } };
/** The words go without what they show if it takes longer than this. */
const LIVE_WAITS = 5000;
/** How far to scroll before a fade is fully there. */
const FADE_OVER = 32;
const wait = (time: number) => new Promise(resolve => window.setTimeout(resolve, time));
const hour = (time: number) => new Date(time).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
/** "Today", or the day it was if the tab has stayed open since. */
const day = (time: number) => {
  const then = new Date(time), midnight = new Date();
  midnight.setHours(0, 0, 0, 0);
  const ago = Math.ceil((midnight.getTime() - time) / 86_400_000);
  return ago <= 0 ? "Today" : ago === 1 ? "Yesterday" : ago < 7 ? then.toLocaleDateString([], { weekday: "long" }) : then.toLocaleDateString([], { month: "short", day: "numeric" });
};
const CONGRATS = /\bcongrat|\bmazel tov\b/i;

/** The conversation, for when the box is drawn again on the same page. */
let kept: { thread: Message[]; count: number; draft: NoteDraft | null; folded?: boolean } = { thread: [], count: 0, draft: null };
/** A full page load would lose what has been said or typed. */
export const chatInUse = () => mindNow().stage !== "hosted" || kept.thread.length > 0 || Boolean(kept.draft) || Boolean(document.querySelector(".ask-box[data-active]"));
/** About opens as a live conversation once a visit. After that it is simply there. */
let greeted = false;
/** Which page this is, counting from the first. */
let page = 0;
/** Another page starts a new conversation. Whatever the old page is still waiting for stays behind with it. */
export const startAfresh = () => { page += 1; kept = { thread: [], count: 0, draft: null }; };
export const forgetConversation = () => { kept = { thread: [], count: 0, draft: null }; greeted = false; };
/** What About opens with stays on About, unless the visitor has said something too. */
const worthKeeping = (thread: Message[]) => thread.some(({ from, given }) => from === "visitor" && !given) ? thread : [];
const settled = (thread: Message[]) => worthKeeping(thread).filter(message => !message.leaving && !message.asks && (message.from === "visitor" || message.text))
  .map((message, index, all) => message.from === "visitor" && !message.personal && all[index + 1]?.from !== "site" ? { ...message, state: "failed" as const } : message);

/** What was said so far, one turn each, ending with what still needs an answer. A reply sent as two texts is one reply, and so are two quick messages in a row. */
const turnsOf = (thread: Message[], here: boolean) => {
  const turns: Array<{ role: "user" | "assistant"; content: string }> = [];
  for (const { from, text: words, personal, aside, local, state, setup } of thread) {
    if (!words || personal || aside || state === "failed" || local && !here) continue;
    // What there was to copy goes along, so a follow-up makes sense.
    const text = setup ? `${words} ${setup.copy}` : words;
    const role = from === "visitor" ? "user" : "assistant";
    const last = turns[turns.length - 1];
    if (last?.role === role) last.content += `${role === "user" ? "\n" : " "}${text}`;
    else if (last || role === "user") turns.push({ role, content: text });
  }
  return turns.slice(-(2 * MAX_TEXTS - 1));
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

/** What the visitor said, shaped like a text message in the box's own grey. It is only ever as wide as its longest line. */
function Said({ message }: { message: Message }) {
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
  return (
    <div className="ask-bubble">
      {message.sound && <VoiceNote sound={message.sound} />}
      <p ref={words} data-said={message.sound && ""}>{message.text}</p>
      {message.tapback && <span className="ask-tapback" role="img" aria-label={TAPBACKS[message.tapback][0]}>{TAPBACKS[message.tapback][1]}</span>}
    </div>
  );
}

/** A reply is only words on the page. The dots draw together into the first word, and the rest is written out from there. */
function Reply({ message, newest, old, opening, onBack, onAsk, onSettle }: { /** The offer to move here has had its answer. */ onSettle: (card: HTMLElement) => void; message: Message; newest: boolean; old: boolean; onAsk: (ready: Ready, words: HTMLElement) => void; /** About's first answer, on its way. */ opening?: Opening; onBack?: () => void }) {
  const { text, card, letter, setup, paragraphs, rows, view, pick } = message;
  const [waited] = useState(!text && !card);
  const asking = useRef<HTMLDivElement | null>(null);
  const [views, setViews] = useState(liveNow);
  // Only an answer hurried along gets here before what it shows.
  useEffect(() => { if (view && text && !views) void loadLive().then(() => setViews(liveNow())); }, [view, text, views]);
  const View = view && (views ?? liveNow())?.[view];
  return (
    <div className="ask-reply" data-list={(rows || view) && ""} data-waited={waited || undefined} data-words={waited && (rows || paragraphs) ? "" : undefined}>
      {text && message.asks && <div className="mind-card" ref={card => { asking.current = card; }}><p>{text}</p><MindSwitch onChoose={() => { if (asking.current) onSettle(asking.current); }} /></div>}
      {text && !message.asks && <div className="ask-words">
        {rows ? <Rows lines={rows} writing={waited} /> : paragraphs ? <Paragraphs lines={paragraphs} writing={waited || Boolean(opening)} /> : <p>{withAddresses(text)}</p>}
        {letter && <div className="ask-letter"><p>{letter.message}</p><p>{letter.name}, {letter.email}</p></div>}
        {setup && <SetupLine setup={setup} open={newest} onBack={onBack} />}
      </div>}
      {text && View && <div className="ask-live"><View old={old} onAsk={onAsk} pick={pick} /></div>}
      {/* One picture is enough. */}
      {card && <LinkCard card={view ? { ...card, image: undefined } : card} />}
      {(opening === "thinking" || opening === "writing") && <span className="ask-dots" data-done={opening === "writing" || undefined} aria-hidden="true"><i /><i /><i /></span>}
      {waited && <span className="ask-dots" data-done={text && "" } {...(text ? { "aria-hidden": true } : { role: "img", "aria-label": "Writing a reply" })}><i /><i /><i /></span>}
    </div>
  );
}

// A conversation with the site, laid out like Messages. The API key stays in /api/chat.
// The bar sits at the foot of its pane and the thread rises above it, so the bar never moves.
interface AskBoxProps {
  /** The project beside the box. A question that names nothing else is about it. */
  about?: string;
  /** Questions to tap above the box. They follow the part of the page on screen. */
  suggestions?: SuggestionSet[];
  /** On About, the page itself is the conversation: what it opens with, what can be tapped next, and the one a link asked for. */
  talk?: { opening: Ready; ready: Ready[]; open?: string };
  /** More questions with written answers than fit above the box, in the order they are offered next, and the one a link asked for. */
  more?: { ready: Ready[]; open?: string };
}

/** How About's opening arrives: an empty pane, the question on its way up, the dots, then the words. */
type Opening = "empty" | "sent" | "thinking" | "writing";
/** When each part starts, and when all of it is there. The questions come in after that. */
const OPENS: [Opening | null, number][] = [["sent", 300], ["thinking", 780], ["writing", 1480], [null, 3830]];
const written = ({ ask, text, paragraphs, rows, view, pick, card, offer }: Ready) => ({ asked: ask, text, paragraphs, rows, view, pick, card, choices: offer ? "offer" as const : undefined });
/** Views made of pictures. Fetching one would tell a server what was asked about. */
const PICTURED = new Set<LiveName>(["start", "work", "best", "photos", "products"]);
/** On the visitor's own computer an answer is only its words, so nothing about it is asked for elsewhere. */
const writtenHere = (ready: Ready) => {
  const { view, card, ...words } = written(ready);
  return { ...words, view: view && PICTURED.has(view) ? undefined : view, card: card && { ...card, image: undefined } };
};
/** Words that offer to take a note, which only hold while notes can be sent. */
const OFFERS_NOTE = /\b(?:notes?|pass (?:it|that|this|something) (?:on|along))\b/i;
const byEmail = (parts: string[]) => {
  const kept = parts.map(part => part.split(/(?<=[.!?])\s+/).filter(line => !OFFERS_NOTE.test(line)).join(" ")).filter(Boolean);
  return kept.join(" ") === parts.join(" ") ? parts : [...kept, BY_EMAIL];
};
/** A note where the site can send one, and otherwise the visitor's own mail app. */
const wayToWrite = async (): Promise<Choices> => await notesCanSend() ? "offer" : "mail";
/** The conversation so far, with About's opening at the end of it if it hasn't been said. */
const begin = (talk: AskBoxProps["talk"]) => {
  const { opening } = talk ?? {};
  if (!opening || kept.thread.some(({ text }) => text === opening.text)) return kept.thread;
  const at = Date.now();
  return [...kept.thread, { id: kept.count + 1, from: "visitor" as const, text: opening.ask, given: true, at }, { id: kept.count + 2, from: "site" as const, given: true, at, ...written(opening) }];
};

export default function AskBox({ about, suggestions, talk, more }: AskBoxProps) {
  const [question, setQuestion] = useState("");
  const reduced = useMotionPreference();
  const [thread, setThread] = useState<Message[]>(() => begin(talk));
  const [mine] = useState(page);
  /** Messages from before are simply there. Only new ones arrive. */
  const [old] = useState(() => new Set(thread.map(message => message.id)));
  const phone = usePhoneLayout();
  /** Put away, but not gone: the box brings it back. On a phone the chat covers the page, so it starts that way there, unless Back has just returned to it. */
  const [folded, setFolded] = useState(() => !talk && kept.thread.length > 0 && (phoneLayout() ? !chatInHistory() && kept.folded !== false : Boolean(kept.folded)));
  const away = useRef(folded);
  away.current = folded;
  const [busy, setBusy] = useState(false);
  const [opening, setOpening] = useState<Opening | null>(() => talk && !greeted && !reduced && thread.at(-1)?.given && !talk.ready.some(({ id }) => id === talk.open) ? "empty" : null);
  const [voice, setVoice] = useState<VoiceStage>("off");
  const [spoken, setSpoken] = useState(false);
  /** A note to Isaac that is being written, one answer at a time. */
  const [draft, setDraft] = useState<NoteDraft | null>(() => kept.draft);
  const loudness = useRef(0);
  const [note, setNote] = useState("");
  const recording = useRef<ReturnType<typeof listen> | null>(null);
  const [canRecord] = useState(voiceSupported);
  // Speech is written down by a server, so there is no mic while the chat promises to stay on this computer.
  const mind = useChatMind();
  const here = mind.stage === "local";
  useEffect(() => { void lookForLocal(); }, []);
  const canSpeak = canRecord && !here;
  useEffect(() => { if (here) recording.current?.cancel(); }, [here]);
  // The switch never cuts anyone off mid-sentence.
  const speaking = voice !== "off";
  useEffect(() => { holdSwitch(speaking); return () => holdSwitch(false); }, [speaking]);
  const field = useRef<HTMLTextAreaElement>(null);
  const box = useRef<HTMLDivElement>(null);
  /** The text pane is open on where the AI runs. */
  const [pane, setPane] = useState(false);
  const [askedOnce, setAskedOnce] = useState(wasOffered);
  const [telling, setTelling] = useState(false);
  const settling = useRef(0);
  useKeyboardLift(field);
  const count = useRef(Math.max(kept.count, ...thread.map(({ id }) => id)));
  const scroller = useRef<HTMLDivElement>(null);
  // On a phone the same push puts the chat away.
  /** How far the newest line still has to rise. */
  const rising = useRef(0);
  /** Each fade deepens with how much there is past its edge, so it comes and goes with the scroll instead of switching on. */
  const measure = (left = rising.current) => {
    const element = scroller.current;
    if (!element) return;
    // The times wait past the right edge, and nothing but a drag should bring them in.
    if (element.scrollLeft) element.scrollLeft = 0;
    rising.current = left;
    const under = -element.scrollTop;
    const over = element.scrollHeight - element.clientHeight - under;
    element.style.setProperty("--fade-foot", `${1 - Math.min(1, Math.max(0, under + left) / FADE_OVER)}`);
    element.style.setProperty("--fade-top", `${1 - Math.min(1, Math.max(0, over) / FADE_OVER)}`);
  };

  // Terminal and the conversation share the space above the box, so talking puts Terminal away.
  const terminal = useContext(TerminalContext);
  /** On a phone, the conversation and Terminal are one sheet over the page. */
  const sheet = useRef<HTMLDivElement>(null);
  /** Nothing said yet, but the box was tapped, so the chat is open with three questions to start from. */
  const [starting, setStarting] = useState(false);
  const up = phone && (Boolean(terminal?.open) || (thread.length > 0 || starting) && !folded);
  /** What the sheet shows. On its way out it keeps showing what it had. */
  const showing = useRef<"terminal" | "chat">("chat");
  if (up) showing.current = terminal?.open ? "terminal" : "chat";
  const atOnce = useRef(false);
  const leave = () => {
    const focused = document.activeElement as HTMLElement | null;
    if (focused?.closest(".ask-box")) focused.blur();
    setFolded(true);
    if (terminal?.open || terminal?.visiting) terminal.dismiss();
  };
  const enter = () => { if (showing.current === "terminal") terminal?.show(); else { setStarting(Boolean(suggestions)); setFolded(false); } };
  const outside = useChatSheet(sheet, { phone, open: up, still: reduced, atOnce, onClose: leave, onOpen: enter, onAway: () => leaveNote() });
  useBackCloses(phone, up, { onClose: now => { atOnce.current = now; leave(); }, onOpen: enter });
  // A link in the chat opens its page behind it, and then the chat goes out.
  useEffect(() => {
    if (!phone || talk || !up || terminal?.open || chatInHistory()) return;
    const frame = requestAnimationFrame(() => setFolded(true));
    return () => cancelAnimationFrame(frame);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // The page a link names may be the one already under the chat.
  const { key, pathname } = useLocation();
  const visited = useRef({ key, pathname });
  useEffect(() => {
    const before = visited.current;
    visited.current = { key, pathname };
    if (phone && up && before.key !== key && before.pathname === pathname) setFolded(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, pathname]);
  // What it covers can't be reached until it is gone.
  useEffect(() => {
    if (!up) return;
    const covered = [...document.querySelectorAll<HTMLElement>("main, .home-body")].filter(part => !part.contains(sheet.current) && !part.hasAttribute("inert"));
    covered.forEach(part => part.setAttribute("inert", ""));
    return () => covered.forEach(part => part.removeAttribute("inert"));
  }, [up]);

  const glide = useGlide(scroller, { on: thread.length > 0, change: thread, still: reduced, onMove: measure, outside });
  const finish = () => { greeted = true; glide.land(); setOpening(null); };
  const playing = opening !== null;
  useEffect(() => {
    if (!talk) return;
    if (!playing) { greeted = true; return; }
    let timers: number[] = [];
    let left = false;
    // The words need their own letters first, or they would move when those arrive.
    void Promise.race([document.fonts?.ready, wait(700)]).then(() => {
      if (!left) timers = OPENS.map(([stage, at]) => window.setTimeout(() => stage ? setOpening(stage) : finish(), at));
    });
    // Anyone who starts doing something has it all at once.
    window.addEventListener("keydown", finish, true);
    window.addEventListener("pointerdown", finish, true);
    return () => { left = true; timers.forEach(window.clearTimeout); window.removeEventListener("keydown", finish, true); window.removeEventListener("pointerdown", finish, true); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing]);
  useLayoutEffect(() => {
    if (opening !== "sent") return;
    const bubble = scroller.current?.querySelector<HTMLElement>("[data-given] .ask-bubble");
    if (bubble) glide.lift(bubble);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [opening]);
  const mounted = useRef(true);
  const latest = useRef(thread);
  latest.current = thread;
  const writing = useRef(draft);
  writing.current = draft;
  /** The last thing said out loud, until it is sent or changed. */
  const said = useRef<{ text: string; sound: Sound } | null>(null);

  const keep = () => { if (mine === page) kept = { thread: settled(due.current ? [...latest.current, due.current] : latest.current), count: count.current, draft: writing.current?.step === "sending" ? { ...writing.current, step: "review" } : writing.current, folded: away.current }; };
  // The next page reads this before this one is gone, so it is always up to date.
  useLayoutEffect(keep, [thread, draft, folded]);
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; recording.current?.cancel(); keep(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const change = (id: number, next: Partial<Message>) => setThread(messages => messages.map(message => message.id === id ? { ...message, ...next } : message));

  const add = (message: Omit<Message, "id" | "at">) => {
    const id = count.current += 1;
    setThread(messages => [...messages, { ...message, id, at: Date.now() }]);
    return id;
  };

  /** Goes up when a note is left halfway, so whatever was still being written to it stops. */
  const noteTurn = useRef(0);
  /** Leaves a note without sending it. The next message is an ordinary question again. */
  const leaveNote = () => {
    if (!writing.current || writing.current.step === "sending") return;
    noteTurn.current += 1;
    early.current = false;
    setDraft(null);
    setBusy(false);
    add({ from: "site", text: STOPPED, personal: true });
  };
  const choicesFor = (next: NoteDraft | null): Choices | undefined => !next ? undefined : next.step === "review" ? "review" : undefined;
  /** Shows a new line and moves the note along with it. Changing something puts it back in the box. */
  const nextLine = async (next: NoteDraft | null, line: string, dots?: number) => {
    setBusy(true);
    const { current: turn } = noteTurn;
    const reply = dots ?? add({ from: "site", personal: true });
    if (dots === undefined) await wait(DOTS_STAY);
    if (!mounted.current) return;
    if (turn !== noteTurn.current) { void drop(reply); return; }
    change(reply, { at: Date.now(), text: line, choices: choicesFor(next), letter: next?.step === "review" ? { name: next.name, email: next.email, message: next.message } : undefined });
    setDraft(next);
    if (next?.editing) setQuestion(next[next.step as "name" | "email" | "message"]);
    setBusy(false);
    if (window.matchMedia?.("(hover: hover)")?.matches) field.current?.focus({ preventScroll: true });
  };
  const mail = async (note: NoteDraft, dots?: number) => {
    setBusy(true);
    setDraft({ ...note, step: "sending" });
    let sent = true;
    const going = sendContactNote({ name: note.name, email: note.email, message: note.message, website: "", id: note.id, took: Date.now() - note.since }).catch(() => { sent = false; });
    // Trying again takes the place of the line that said it failed.
    const before = latest.current.at(-1);
    const again = dots === undefined && before?.choices === "failed";
    if (again) change(before.id, { text: undefined, choices: undefined });
    const reply = dots ?? (again ? before.id : add({ from: "site", personal: true }));
    await Promise.all([going, wait(DOTS_STAY)]);
    if (!mounted.current) return;
    change(reply, sent ? { text: `Sent. When Isaac writes back, it’ll come to ${note.email}.`, at: Date.now() } : { text: "That didn’t send, but your note is safe here.", choices: "failed", at: Date.now() });
    setDraft(sent ? null : { ...note, step: "review" });
    setBusy(false);
  };
  /** Tapping a choice does what typing it would, without a message of its own. */
  const choose = (pick: "write" | "send" | "edit") => {
    if (busy) return;
    glide();
    const note = writing.current;
    if (pick === "write") { const next = startNote(); void nextLine(next, "Happy to pass that on. What’s your name?"); return; }
    if (!note) return;
    if (pick === "send") void mail(note);
    else void nextLine({ ...note, step: "change" }, CHANGE);
  };
  /** Delivered, then Read, then the dots where the answer will be. True once something else has taken over. */
  const reads = async (id: number, reply: Partial<Message> & { id: number }, over: () => boolean) => {
    await wait(READ_AFTER);
    if (!mounted.current || over()) return true;
    change(id, { state: "read" });
    await wait(DOTS_AFTER - READ_AFTER);
    if (!mounted.current || over()) return true;
    setThread(messages => [...messages, { from: "site", at: Date.now(), ...reply }]);
    await wait(DOTS_STAY);
    if (!mounted.current) return true;
    if (over()) { void drop(reply.id); return true; }
    return false;
  };
  const answer = async (id: number, note: NoteDraft, text: string) => {
    setBusy(true);
    const { draft: next, say: line, send: go } = answerNote(note, text);
    const { current: turn } = noteTurn;
    const reply = count.current += 1;
    if (await reads(id, { id: reply, personal: true }, () => turn !== noteTurn.current)) return;
    if (go) void mail(note, reply); else void nextLine(next, line, reply);
  };

  /** The reply being waited for. Saying something else in the meantime lets go of it, and the next one answers both. */
  const run = useRef({ number: 0, reply: 0 });
  /** A note's next question can't be skipped, so words sent too early wait for it. */
  const early = useRef(false);
  /** A written answer whose question was only just sent. */
  const due = useRef<Message | null>(null);
  const send = async (id: number, said: Message[]) => {
    const { number } = run.current = { number: run.current.number + 1, reply: count.current += 1 };
    const { reply } = run.current;
    // Decided once, so a switch while waiting can't send this question anywhere else.
    const local = said.find(message => message.id === id)?.local;
    const over = () => !mounted.current || run.current.number !== number;
    setBusy(true);
    const sent = Date.now();
    const until = (time: number) => wait(sent + time - Date.now());
    const read = window.setTimeout(() => change(id, { state: "read" }), READ_AFTER);
    const dots = window.setTimeout(() => {
      if (over()) return;
      setThread(messages => [...messages, { id: reply, from: "site", local, at: Date.now() }]);
    }, DOTS_AFTER);
    const put = (message: Omit<Message, "id" | "at" | "from">, tapback?: Tapback) => setThread(messages => {
      const words: Message = { ...message, id: reply, from: "site", local, at: Date.now() };
      const all = messages.map(one => one.id === id ? { ...one, state: "read" as const, ...(tapback && { tapback }) } : one.id === reply ? words : one);
      return all.some(one => one.id === reply) ? all : [...all, words];
    });
    try {
      // Follow-ups make sense only with what came before, up to what the server accepts.
      const result = local ? await askLocalAssistant(turnsOf(said, true), about) : await askSiteAssistant(turnsOf(said, false), undefined, { brief: true, about, shown: said.flatMap(({ asked, local: kept }) => asked && !kept ? asked : []) });
      if (over()) return;
      const known = !local && result.answer ? namedAnswer(result.answer, said.find(message => message.id === id)?.text ?? "") : undefined;
      if (known) {
        if (known.view) await Promise.race([loadLive(), wait(LIVE_WAITS)]);
        await until(DOTS_AFTER + DOTS_STAY);
        if (over()) return;
        // The same link never shows twice.
        put({ ...written(known), choices: undefined, card: latest.current.some(message => message.card && message.card.url === known.card?.url) ? undefined : known.card });
        setBusy(false);
        reveal();
        return;
      }
      if (result.contact === "form") {
        // They want to write to Isaac, so the reply is simply the first question.
        const way = await wayToWrite();
        if (over()) return;
        await until(DOTS_AFTER + DOTS_STAY);
        if (over()) return;
        if (way === "mail") {
          put({ text: BY_EMAIL, choices: way });
          setBusy(false);
          return;
        }
        put({ text: "Happy to pass that on. What’s your name?", personal: true });
        setDraft(startNote());
        setBusy(false);
        return;
      }
      const way = result.contact === "offer" ? await wayToWrite() : undefined;
      if (over()) return;
      const words = (result.parts?.length ? result.parts : [result.message ?? ""]).map(part => part.replace(/\s+/g, " ").trim());
      const parts = way === "mail" ? byEmail(words) : words;
      const justReacted = said.filter(message => message.from === "visitor").slice(-2, -1)[0]?.tapback;
      const tapback = result.reaction !== justReacted ? result.reaction : undefined;
      await until(DOTS_AFTER + DOTS_STAY);
      if (over()) return;
      // The link and the offer come with the last text, so there is one arrival and not three. The same link never shows twice, unless they ask for it.
      const card = result.previews?.find(({ url, asked }) => asked || !latest.current.some(message => message.card?.url === url));
      const extras = { card, choices: way };
      put({ text: parts[0], ...(parts.length < 2 ? extras : {}) }, tapback);
      for (const [index, part] of parts.slice(1).entries()) {
        await wait(SECOND_AFTER);
        if (over()) return;
        add({ from: "site", text: part, local, ...(index === parts.length - 2 ? extras : {}) });
      }
    } catch {
      // Never sent, so it was never read, and nobody is writing.
      window.clearTimeout(read);
      window.clearTimeout(dots);
      await until(DOTS_AFTER);
      if (over()) return;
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

  const mobile = useIsMobile();
  const [terminalUsed, setTerminalUsed] = useState(false);
  /** Escape or a click anywhere empty in the pane puts the conversation away, as it does Terminal. On a phone it has the screen, so there it is the X, a push to the left, or Back.
      A pane that is only visiting has its own version (SiteChromeProvider), and on About the conversation is the page. */
  const putAway = () => { if (phone) { leave(); return; } setFolded(true); leaveNote(); };
  const wasVisiting = useRef(false);
  useEffect(() => { if (!phone && wasVisiting.current && !terminal?.visiting) leaveNote(); wasVisiting.current = Boolean(terminal?.visiting); }, [terminal?.visiting]);
  const closable = (phone ? up : thread.length > 0 && !folded && !talk) && !terminal?.open && !terminal?.visiting;
  useEffect(() => {
    if (!closable) return;
    let press = { x: 0, y: 0, selecting: false };
    const down = ({ clientX: x, clientY: y }: PointerEvent) => { press = { x, y, selecting: Boolean(window.getSelection()?.toString()) }; };
    const escape = (event: globalThis.KeyboardEvent) => { if (event.key === "Escape" && !event.defaultPrevented && !event.isComposing && !isSiteOverlayOpen()) putAway(); };
    const outside = (event: MouseEvent) => {
      const target = event.target as Element;
      // Selecting words, or letting go of a selection, is not a click.
      if (press.selecting || window.getSelection()?.toString() || Math.hypot(event.clientX - press.x, event.clientY - press.y) > 6 && event.detail) return;
      if (mobile) {
        if (target.closest(".ask-box > *, .site-header-xray, .site-sidebar-panel")) return;
        // The tap that closes it does nothing else.
        event.preventDefault();
        event.stopPropagation();
        putAway();
        return;
      }
      const area = field.current?.closest(".home-pane")?.getBoundingClientRect();
      if (area && event.clientX <= area.right && !target.closest("a, button, input, textarea, nav, .ask-row > div > *, .ask-box-card, .ask-box-note")) putAway();
    };
    document.addEventListener("keydown", escape);
    if (phone) return () => document.removeEventListener("keydown", escape);
    document.addEventListener("pointerdown", down, true);
    document.addEventListener("click", outside, mobile);
    return () => { document.removeEventListener("pointerdown", down, true); document.removeEventListener("keydown", escape); document.removeEventListener("click", outside, mobile); };
  }, [closable, mobile, phone]);
  useEffect(() => { if (terminal?.open) setTerminalUsed(true); }, [terminal?.open]);
  /** A tile sends its question like any other, and the answer is already written. The same one twice in a row is not asked again, and an older copy moves down. */
  const pick = (id: string) => {
    const setup = tileReply(id);
    if (!setup?.ask) return;
    if (latest.current.filter(message => !message.leaving).at(-1)?.tile === id) { setFolded(false); terminal?.close(); return; }
    ask(setup.ask, setup);
  };
  /** A question about setup that has one right answer gets it without the AI. */
  const tell = async (id: number, setup: SetupReply, tile?: string, local?: boolean) => {
    const { number } = run.current = { number: run.current.number + 1, reply: count.current += 1 };
    const { reply } = run.current;
    const over = () => !mounted.current || run.current.number !== number;
    setBusy(true);
    if (await reads(id, { id: reply, tile, local }, over)) return;
    change(reply, { text: setup.text, setup, at: Date.now() });
    setBusy(false);
  };
  /** About's three questions: its own until something is asked, then the ones that follow from the last answer. Once nothing new is left, the last ones stay. */
  const offeredAfter = (said: Parameters<typeof followUps>[0], shown: Ready[]) => {
    const next = said.some(line => line.from === "visitor" && !("given" in line && line.given)) ? followUps(said, ROWS, { also: talk?.ready }) : talk?.ready ?? [];
    const three = [...new Map([...next, ...shown, ...talk?.ready ?? []].map(one => [one.ask, one])).values()].slice(0, ROWS);
    // One that stays keeps its line.
    const stays = shown.map(({ ask: kept }) => three.find(one => one.ask === kept)), fresh = three.filter(one => !stays.includes(one));
    return three.map((_, row) => stays[row] ?? fresh.shift()!);
  };
  const [offered, setOffered] = useState(() => offeredAfter(thread, []));
  /** An answer taller than the space shows from its question down, and not from its end up. */
  const reveal = (arriving = false) => requestAnimationFrame(() => {
    const element = scroller.current;
    const from = [...element?.querySelectorAll<HTMLElement>('.ask-row[data-from="visitor"]') ?? []].pop();
    if (!element || !from || !talk) return;
    const behavior = reduced || arriving ? "auto" as const : "smooth" as const;
    const tall = element.firstElementChild!.getBoundingClientRect().height - from.offsetTop;
    const space = element.clientHeight - parseFloat(getComputedStyle(element).paddingBottom);
    if (tall <= space) return;
    // A list that fits without its question is better whole.
    const list = element.querySelector<HTMLElement>(".ask-row:last-child .ask-reply[data-list]");
    if (list && list.offsetHeight <= space - 28) return;
    const room = element.clientHeight - 40;
    // It ends between two lines, and never halfway through one.
    const start = from.getBoundingClientRect().top;
    const foot = start + room;
    const range = document.createRange();
    range.selectNodeContents(element);
    const cut = [...range.getClientRects?.() ?? []].filter(({ top, bottom, height }) => height < 40 && top < foot && bottom > foot).map(({ top }) => top);
    element.scrollTo({ top: room - tall - (cut.length ? foot - Math.min(...cut) : 0), behavior });
  });
  /** The newest written answer. About's three changed for it when it was asked for. */
  const writtenLast = useRef(0);
  /** A written answer needs no waiting for, so the box stays free. */
  const answerReady = async (id: number, ready: Ready, local?: boolean) => {
    const { number } = run.current = { number: run.current.number + 1, reply: 0 };
    setBusy(false);
    if (talk) setOffered(shown => offeredAfter([...latest.current, { from: "visitor", text: ready.ask }, { from: "site", text: ready.text, card: ready.card, view: ready.view }], shown));
    const reply = writtenLast.current = count.current += 1;
    const words = local ? writtenHere(ready) : written(ready);
    due.current = { id: reply, from: "site", local, ...words, choices: undefined, at: Date.now() };
    const [way, late] = await Promise.all([ready.offer ? wayToWrite() : undefined, reads(id, { id: reply, local }, () => run.current.number !== number), ready.view && Promise.race([loadLive(), wait(LIVE_WAITS)])]);
    if (late || !due.current || run.current.number !== number) return;
    due.current = null;
    // The same link never shows twice.
    const card = latest.current.some(message => message.card && message.card.url === words.card?.url) ? undefined : words.card;
    change(reply, { at: Date.now(), ...words, card, ...(way === "mail" && ready.mail ? { text: ready.mail } : {}), choices: way });
    reveal();
  };
  /** Every question here with a written answer. */
  const answered = talk?.ready ?? [...suggestions?.flatMap(({ ready }) => ready) ?? [], ...more?.ready ?? []];
  const writtenFor = (question: string) => readyFor(question, answered) ?? typedAnswer(question);
  /** Where the typed words are, so their bubble can start as them. */
  const typedAt = (): Takeoff | undefined => {
    const input = field.current, foot = input?.closest(".ask-box-card")?.getBoundingClientRect();
    if (!input || !foot || !input.value.trim()) return;
    const { left, top } = input.getBoundingClientRect();
    const { paddingLeft, paddingTop, lineHeight } = getComputedStyle(input);
    const line = parseFloat(lineHeight) || 24, above = parseFloat(paddingTop) || 0;
    return { x: left - foot.left + (parseFloat(paddingLeft) || 0), y: top + above + line / 2 - foot.bottom, seen: true };
  };
  /** A question that was tapped turns into the message itself. */
  const tappedAt = (words: HTMLElement): Takeoff | undefined => {
    const foot = field.current?.closest(".ask-box-card")?.getBoundingClientRect();
    if (!foot) return;
    const { left, top, height } = words.getBoundingClientRect();
    const { color } = getComputedStyle(words);
    if (!reduced) words.animate?.([{ opacity: 0 }, { opacity: 0 }], 240);
    return { x: left - foot.left, y: top + height / 2 - foot.bottom, seen: true, bare: color };
  };
  /** The question under the last answer goes with a short fade, where it stood, when something else is said instead. */
  const fadeAfter = () => {
    const words = scroller.current?.querySelector<HTMLElement>(".ask-after span"), card = field.current?.closest(".ask-box-card");
    if (reduced || !words?.animate || !card) return;
    const foot = card.getBoundingClientRect(), { left, top } = words.getBoundingClientRect();
    // Scrolled out of sight, there is nothing to fade.
    if (top + words.offsetHeight > foot.top) return;
    const copy = words.cloneNode(true) as HTMLElement;
    copy.className = "ask-after-gone";
    copy.setAttribute("aria-hidden", "true");
    Object.assign(copy.style, { left: `${left - foot.left}px`, bottom: `${foot.bottom - top - words.offsetHeight}px` });
    card.append(copy);
    copy.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 140, easing: "linear" }).onfinish = () => copy.remove();
  };
  const ask = (text: string, picked?: SetupReply | Ready, from = picked ? undefined : typedAt()) => {
    const content = text.trim();
    if (!content) return;
    if (opening) finish();
    terminal?.close();
    if (busy && draft && !picked) { early.current = true; return; }
    recording.current?.cancel();
    // Sent as spoken, it goes as a voice message. Edited, it is only text.
    const sound = said.current?.text === content ? said.current.sound : undefined;
    said.current = null;
    // Words waiting in the box stay when it was a tile that spoke.
    if (!picked) setQuestion("");
    setNote("");
    setFolded(false);
    const ready = picked && !("copy" in picked) ? picked : !draft ? writtenFor(content) : undefined;
    const tile = ready ? undefined : picked?.id;
    const local = mindNow().stage === "local" || undefined;
    setPane(false);
    const id = count.current += 1;
    const note = draft && !picked && !movesOn(draft.step, content) ? draft : null;
    if (draft && !picked && !note) setDraft(null);
    if (busy) void drop(run.current.reply);
    const letGo = busy ? run.current.reply : 0;
    // A written answer still on its way is there at once, so no question is passed over.
    const { current: owed } = due;
    const before = owed ? [...latest.current.filter(message => message.id !== owed.id), owed] : latest.current;
    due.current = null;
    const next: Message[] = [...before.filter(message => !message.asks).filter(message => !tile || message.tile !== tile).map(message => message.id === letGo && !message.text ? { ...message, leaving: true } : message), { id, from: "visitor", text: content, state: "delivered", sound, personal: note ? true : undefined, tile, local, at: Date.now() }];
    glide(from ?? { x: 18, y: -26 });
    if (!picked) fadeAfter();
    setThread(next);
    if (note) { void answer(id, note, content); return; }
    if (CONGRATS.test(content) && !reduced) window.setTimeout(throwConfetti, 520);
    if (ready) { void answerReady(id, ready, local); return; }
    const setup = picked as SetupReply | undefined ?? setupAsked(content, latest.current.filter(message => message.setup).pop()?.setup);
    if (setup) void tell(id, setup, tile, local); else void send(id, next);
  };
  /** Which suggestion was tapped is counted by its id, and only while the chat is hosted. Words someone typed never are. */
  const tapped = (ready: Ready, words: HTMLElement) => {
    if (mindNow().stage !== "local") countQuestion(ready.id);
    ask(ready.ask, ready, tappedAt(words));
  };
  useEffect(() => {
    if (busy || !early.current) return;
    early.current = false;
    ask(question);
  }, [busy]);
  useEffect(() => { if (talk) void document.fonts?.ready.then(() => { if (mounted.current && !run.current.number) reveal(true); }); }, []);
  // A link such as /about#experience opens with that one answered.
  const wanted = (talk ?? more)?.open;
  useEffect(() => {
    const ready = answered.find(({ id }) => id === wanted);
    if (ready && latest.current.filter(({ from }) => from === "visitor").at(-1)?.text !== ready.ask) ask(ready.ask, ready);
  }, [wanted]);
  const retry = (message: Message) => {
    if (busy) return;
    // It goes again as the newest message, the way Messages does it.
    // Said while the chat was on this computer, it stays here, even after moving back to the cloud.
    const local = message.local || mindNow().stage === "local" || undefined;
    const next: Message[] = [...thread.filter(({ id }) => id !== message.id), { ...message, state: "delivered", local, at: Date.now() }];
    setThread(next);
    const setup = setupAsked(message.text ?? ""), ready = writtenFor(message.text ?? "");
    if (ready) void answerReady(message.id, ready, local); else if (setup) void tell(message.id, setup, message.tile, local); else void send(message.id, next);
  };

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
  };
  const bringBack = () => { if (phone && terminal?.open) return; setFolded(false); if (phone && suggestions) setStarting(true); if (mobile || thread.length) terminal?.close(); };
  const submit = (event: FormEvent) => { event.preventDefault(); ask(question); };

  // The words land in the field to check. Nothing is sent until the visitor sends it.
  const speak = async () => {
    if (recording.current) { recording.current.stop(); return; }
    setNote("");
    setVoice("asking");
    const session = recording.current = listen({
      onStart: () => setVoice("listening"),
      onLevel: level => { loudness.current = level; },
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
      loudness.current = 0;
      recording.current = null;
      if (mounted.current) setVoice("off");
    }
  };

  /** The opening is said once, by the status line, so the conversation keeps quiet until something new is said. */
  const quiet = Boolean(talk) && thread.at(-1)?.given;
  const lastSent = thread.filter(message => message.from === "visitor").pop()?.id;
  // A tile can be tapped halfway through a note, and the note's choices stay.
  const last = thread.filter(({ tile, aside }) => !tile && !aside).pop();
  // The box is empty, except while a note to Isaac needs a name, an address or a message.
  const newest = thread.filter(({ aside }) => !aside).at(-1);
  // The chat talks about itself only when nothing else is going on.
  const idle = !busy && !draft && !opening && voice === "off" && !terminal?.open;
  /** It will offer to move here once the first answer has been read. */
  const offering = !talk && !askedOnce && mind.stage === "hosted" && Boolean(mind.offer);
  const ripe = offering && idle && !folded && newest?.from === "site" && Boolean(newest.text) && !newest.given && !newest.personal && !newest.choices && !newest.setup ? newest.id : 0;
  useEffect(() => {
    if (!ripe) return;
    let over = false;
    const timer = window.setTimeout(async () => {
      const id = add({ from: "site", aside: true });
      await wait(DOTS_STAY);
      if (!mounted.current) return;
      // Something else was said first, so it waits for the next answer.
      if (over) { void drop(id); return; }
      const { offer } = mindNow();
      change(id, { text: offer?.size && !offer.saved ? OFFER : OFFER_READY, asks: true, at: Date.now() });
      nowOffered();
      setAskedOnce(true);
    }, OFFER_AFTER);
    return () => { over = true; window.clearTimeout(timer); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ripe]);
  const asking = thread.some(({ asks }) => asks);
  const { news } = mind;
  const newsReady = Boolean(news) && idle && !asking && !telling;
  useEffect(() => {
    if (!news || !newsReady) return;
    setTelling(true);
    const id = add({ from: "site", aside: true });
    void wait(DOTS_STAY).then(() => {
      if (!mounted.current) return;
      change(id, { text: NEWS[news](mindNow().offer?.size), at: Date.now() });
      toldNews(news);
      setTelling(false);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [newsReady]);
  /** The button by the mic comes once there is something to change: after the first answer, and once the offer has gone. */
  const mindShown = Boolean(mind.offer) && (mind.stage !== "hosted" || !folded && !asking && !offering && thread.some(({ from, text, given, personal, aside }) => from === "site" && text && !given && !personal && !aside));
  const paneOpen = pane && mindShown;
  useEffect(() => {
    if (!paneOpen) return;
    const press = (event: PointerEvent) => { if (!(event.target as Element).closest?.(".mind-pane, .mind-button")) setPane(false); };
    // Escape closes this first, and the conversation only after that.
    const escape = (event: globalThis.KeyboardEvent) => { if (event.key !== "Escape" || event.defaultPrevented) return; event.preventDefault(); setPane(false); };
    document.addEventListener("pointerdown", press, true);
    document.addEventListener("keydown", escape, true);
    return () => { document.removeEventListener("pointerdown", press, true); document.removeEventListener("keydown", escape, true); };
  }, [paneOpen]);
  /** The offer has its answer. The card shrinks into the button by the mic, which is where to find the switch from now on. */
  const settle = (id: number, card: HTMLElement) => {
    window.clearTimeout(settling.current);
    settling.current = window.setTimeout(() => {
      if (!mounted.current) return;
      const from = card.getBoundingClientRect(), foot = box.current?.getBoundingClientRect();
      if (foot && !reduced && card.isConnected && card.animate) {
        const copy = card.cloneNode(true) as HTMLElement;
        copy.setAttribute("aria-hidden", "true");
        copy.setAttribute("inert", "");
        Object.assign(copy.style, { position: "absolute", zIndex: "1", left: `${from.left - foot.left}px`, bottom: `${foot.bottom - from.bottom}px`, width: `${from.width}px`, pointerEvents: "none" });
        box.current!.append(copy);
        const half = foot.height / 2, x = foot.right - (canSpeak ? 68 : 24) - (from.left + from.width / 2), y = foot.bottom - half - (from.top + from.height / 2);
        copy.animate([{ transform: "none", opacity: 1 }, { opacity: .9, offset: .4 }, { transform: `translate(${x}px, ${y}px) scale(.08)`, opacity: 0 }], { duration: 480, easing: "cubic-bezier(.3, 0, .1, 1)" }).onfinish = () => copy.remove();
      }
      setThread(messages => messages.filter(message => message.id !== id));
    }, SETTLE);
  };
  /** One more question after an answer, until something else is said. About has its own. */
  const answeredLast = !talk && !offering && !thread.some(({ asks }) => asks) && !busy && !draft && newest?.from === "site" && newest.text && !newest.leaving && !newest.choices && !newest.setup && !newest.personal;
  // A thank-you that got a heart back wasn't a question.
  const thanked = Boolean(thread.find(({ id }) => id === lastSent)?.tapback);
  const next = answeredLast && !thanked ? followUp(thread, pathname.startsWith("/projects/") ? about : undefined, more?.ready) : undefined;
  // An answer the AI wrote, here or in the cloud, changes About's three as a written one does.
  const answeredBy = talk && !busy && !thanked && newest?.from === "site" && !newest.given && !newest.setup && !newest.personal && !newest.asks && newest.text ? newest.id : undefined;
  useEffect(() => {
    if (answeredBy !== undefined && answeredBy !== writtenLast.current) setOffered(shown => offeredAfter(latest.current, shown));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [answeredBy]);
  const hint = draft ? NOTE_HINTS[draft.step] ?? "Send it, or edit it" : "";
  const step = draft?.step;
  const active = busy || voice !== "off" || Boolean(note) || Boolean(question) || thread.length > 0;

  return (
    <section className="ask-box" data-opening={opening ?? undefined} data-talk={talk && ""} data-active={active || undefined} aria-label="Ask about Isaac">
      <div ref={box} className="ask-box-card">
        <div className="ask-box-pane">
        <MindPane open={paneOpen} />
        <form className="ask-box-form" data-voice={voice} data-mic={canSpeak || undefined} data-mind={mindShown || undefined} data-moving={mind.stage === "starting" || undefined} data-busy={busy || undefined} onSubmit={submit}>
          <button type="submit" disabled={!question.trim()} aria-label="Send">
            <ArrowUp size={18} aria-hidden="true" />
          </button>
          <textarea
            ref={field}
            rows={1}
            data-spoken={spoken || undefined}
            onAnimationEnd={() => setSpoken(false)}
            value={question}
            onChange={event => { setQuestion(event.target.value); setNote(""); setFolded(false); }}
            onKeyDown={fieldKey}
            onFocus={bringBack}
            // It may still have the focus from before the conversation was put away.
            onClick={bringBack}
            aria-label={step && NOTE_HINTS[step] || "Ask anything about Isaac"}
            maxLength={step === "message" ? 4000 : 500}
            autoComplete={step === "name" ? "name" : step === "email" ? "email" : "off"}
            inputMode={step === "email" ? "email" : undefined}
            autoCapitalize={step === "email" ? "none" : undefined}
            enterKeyHint="send"
          />
          {hint && !question && <span className="ask-box-prompt" aria-hidden="true"><span key={hint}>{hint}</span></span>}
          {canSpeak && <VoiceWave stage={voice} level={loudness} />}
          <MindButton shown={mindShown} open={paneOpen} onPress={() => setPane(open => !open)} />
          {canRecord && (
            <button type="button" className="ask-box-mic" data-shown={canSpeak || undefined} aria-hidden={!canSpeak} data-voice={voice} disabled={!canSpeak || voice === "writing"} onClick={() => void speak()}
              aria-label={voice === "off" ? "Ask out loud" : voice === "writing" ? "Writing down what you said" : "Stop listening"}>
              {voice === "listening" ? <Square className="ask-box-stop" size={12} aria-hidden="true" /> : <Mic size={18} strokeWidth={1.75} aria-hidden="true" />}
            </button>
          )}
        </form>
        </div>
      </div>
      <p className="ask-box-note" role="alert">{note}</p>
      <span className="sr-only" role="status">{voice === "asking" ? "Allow the microphone." : voice === "listening" ? "Listening. Pause to finish." : voice === "writing" ? "Writing that down." : opening === "writing" ? talk?.opening.text : ""}</span>
      {/* They give way to the conversation, except on About, where they are the rest of it. They come back once it is put away. */}
      {(talk || suggestions) && <Suggestions sets={talk ? [{ ready: offered }] : suggestions!} away={Boolean(draft) || !talk && (up || thread.length > 0 && !folded)} onPick={tapped} />}
      {!terminal?.visiting && <CookieNote />}
      <div ref={sheet} className="ask-sheet" data-showing={showing.current} {...(phone && !up ? { inert: "" } : {})}>
      {thread.length > 0 && <div className="ask-thread" data-folded={folded || undefined}>
        <div ref={scroller} className="ask-thread-scroll" onScroll={() => measure()}>
          <div role="log" aria-label="Conversation" aria-live={quiet ? "off" : undefined} aria-busy={busy}>
            {/* Nobody sent the opening, so it has no time. */}
            {!thread[0].given && <div className="ask-time" data-old={old.size > 0 && !opening || undefined}><p>{day(thread[0].at)} {hour(thread[0].at)}</p></div>}
            {thread.map((message, index) => {
              const { state, choices } = message;
              // A line on its way out no longer counts as a neighbour, so nothing shifts again once it is gone.
              const above = thread.slice(0, index).reverse().find(({ leaving }) => !leaving);
              const open = choices && message === last && !busy;
              return (
                <div key={message.id} className="ask-row" data-from={message.from} data-old={old.has(message.id) || undefined} data-given={message.given || undefined} data-tapped={message.tapback && "" } data-leaving={message.leaving || undefined} data-first={above?.from !== message.from || message.aside || undefined}>
                  <div>
                    <span className="sr-only">{message.from === "visitor" ? "You: " : ""}</span>
                    {message.from === "visitor" ? <Said message={message} /> : <Reply message={message} newest={message === newest} old={old.has(message.id)} onAsk={tapped} onSettle={card => settle(message.id, card)} opening={message.given && opening || undefined} onBack={terminal?.show} />}
                    {choices && <div className="ask-choices" data-shown={open || undefined} {...(!open ? { inert: "" } : {})}><div>
                      {choices === "offer" ? <button type="button" onClick={() => choose("write")}>Write to Isaac</button>
                        : choices === "mail" ? <a href={OWN_MAIL}>Use your own email</a>
                        : <>
                          <button type="button" onClick={() => choose("send")}>{choices === "failed" ? "Try again" : "Send"}</button>
                          {choices === "failed" && draft ? <a href={mailNote(draft)}>Use your own email</a> : <button type="button" onClick={() => choose("edit")}>Edit</button>}
                        </>}
                    </div></div>}
                    {message.from === "visitor" && <div className="ask-state" data-shown={state === "failed" || state && message.id === lastSent || undefined} data-landing={old.has(message.id) ? undefined : ""}>
                      <div>{state === "failed" ? <p><span>Not delivered</span> <button type="button" disabled={busy} onClick={() => retry(message)}>Try again</button></p>
                        : <p data-state={state}><span aria-hidden={state === "read" || undefined}>Delivered</span><span aria-hidden={state !== "read" || undefined}>Read</span></p>}</div>
                    </div>}
                  </div>
                </div>
              );
            })}
            {next && <div key={`after-${newest!.id}`} className="ask-row ask-after" data-old={old.has(newest!.id) || undefined}>
              <div><button type="button" onClick={event => tapped(next, event.currentTarget.firstElementChild as HTMLElement)}><span>{next.ask}</span></button></div>
            </div>}
          </div>
        </div>
        {/* For the keyboard and screen readers. It shows only while it has the focus. */}
        {!talk && !phone && <button type="button" className="ask-fold" onClick={() => { putAway(); if (terminal?.visiting) terminal.dismiss(); else field.current?.focus({ preventScroll: true }); }}>Close the conversation</button>}
      </div>}
      {terminal && (terminal.open || terminalUsed) && <TerminalPane open={terminal.open} onClose={phone ? leave : terminal.dismiss} onPick={pick} />}
      {phone && !talk && suggestions && <div className="ask-starters"><Suggestions sets={suggestions} away={!up || thread.length > 0} onPick={tapped} /></div>}
      {phone && <CornerClose className="ask-close" aria-label="Close the chat" onClick={leave} />}
      </div>
    </section>
  );
}
