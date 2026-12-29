import { type FormEvent, useEffect, useRef, useState } from "react";
import { ArrowRight, ArrowUp, Mic, Square, X } from "lucide-react";
import { Link } from "react-router-dom";
import { askSiteAssistant, type ChatSource } from "@/lib/chatClient";
import { listen, VoiceError, voiceSupported, type VoiceProblem } from "@/lib/voice";
import "./ask-box.css";

type Answer = { id: number; text: string; source?: ChatSource };

// Long enough for the card to reach its darkest grey, even when the answer is instant.
const MIN_THINKING = 900;

const VOICE_NOTES: Record<VoiceProblem, string> = {
  denied: "The microphone is blocked. Allow it in your browser, or type instead.",
  "no-mic": "No microphone found. You can type instead.",
  "in-use": "Another app is using the microphone. Close it, or type instead.",
  quiet: "I didn’t catch that. Tap the mic to try again.",
  busy: "That’s a lot of questions. Give it a minute, or type instead.",
  unavailable: "Voice isn’t working right now. You can type instead.",
};

// One question, one short written answer. The API key stays in /api/chat.
// It sits at the foot of its pane, and the answer opens above it, so the box never moves.
interface AskBoxProps {
  /** The project beside the box. A question that names nothing else is about it. */
  about?: string;
  /** The quiet prompt inside the box. */
  prompt?: string;
}

export default function AskBox({ about, prompt = "Ask about Isaac’s work" }: AskBoxProps) {
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState<Answer | null>(null);
  const [busy, setBusy] = useState(false);
  const [keyboard, setKeyboard] = useState(false);
  const [voice, setVoice] = useState<"off" | "asking" | "listening" | "writing">("off");
  const [note, setNote] = useState("");
  const [canSpeak] = useState(voiceSupported);
  const recording = useRef<ReturnType<typeof listen> | null>(null);
  const field = useRef<HTMLInputElement>(null);
  const mic = useRef<HTMLButtonElement>(null);
  const pressed = useRef(false);
  const asked = useRef(0);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; recording.current?.cancel(); };
  }, []);

  const ask = async (text: string) => {
    const content = text.trim();
    if (!content || busy) return;
    recording.current?.cancel();
    setQuestion(content);
    setNote("");
    setBusy(true);
    const breath = new Promise(resolve => window.setTimeout(resolve, MIN_THINKING));
    let next: Omit<Answer, "id">;
    try {
      const result = await askSiteAssistant([{ role: "user", content }], undefined, { brief: true, about });
      next = { text: (result.message ?? "").replace(/\s+/g, " ").trim(), source: result.sources?.find(source => source.url?.startsWith("/")) };
    } catch {
      next = { text: "Something went wrong. Please try again." };
    }
    await breath;
    if (!mounted.current) return;
    setAnswer({ ...next, id: asked.current += 1 });
    setBusy(false);
  };

  const submit = (event: FormEvent) => { event.preventDefault(); void ask(question); };
  // Emptying the field starts over.
  const change = (text: string) => { setQuestion(text); setNote(""); if (!text && !busy) setAnswer(null); };

  // The words land in the field to check. Nothing is sent until the visitor sends it.
  const speak = async () => {
    if (recording.current) { recording.current.stop(); return; }
    setNote("");
    setVoice("asking");
    const session = recording.current = listen({
      onStart: () => setVoice("listening"),
      onLevel: level => mic.current?.style.setProperty("--voice", level.toFixed(2)),
      onWriting: () => setVoice("writing"),
    });
    try {
      const said = await session.text;
      if (!mounted.current) return;
      setQuestion(current => `${current.trim()} ${said}`.trim().slice(0, 500));
      // A phone would cover the page with its keyboard.
      if (window.matchMedia("(hover: hover)").matches) field.current?.focus({ preventScroll: true });
    } catch (error) {
      if (mounted.current && error instanceof VoiceError) setNote(VOICE_NOTES[error.problem]);
    } finally {
      recording.current = null;
      if (mounted.current) setVoice("off");
    }
  };

  const shown = voice === "listening" ? "Listening" : voice === "writing" ? "Writing that down" : voice === "asking" ? "Allow the microphone" : prompt;
  const active = busy || voice !== "off" || Boolean(note) || Boolean(question) || Boolean(answer);

  return (
    <section className="ask-box" data-active={active || undefined} aria-label="Ask about Isaac">
      <div className={`ask-box-card${busy || voice === "writing" ? " is-thinking" : ""}`}>
        <form className={`ask-box-form${keyboard ? " is-keyboard" : ""}`} onSubmit={submit}
          onPointerDown={() => { pressed.current = true; setKeyboard(false); }}
          onFocus={event => {
            // Browsers treat a clicked text field as keyboard focus, so tell the two apart here.
            if (event.target instanceof HTMLInputElement && !pressed.current) setKeyboard(true);
            pressed.current = false;
          }}
          onBlur={() => { pressed.current = false; setKeyboard(false); }}>
          <span className="ask-box-shade" aria-hidden="true" />
          {canSpeak && (
            <button ref={mic} type="button" className="ask-box-mic" data-voice={voice} disabled={busy || voice === "writing"} onClick={() => void speak()}
              aria-label={voice === "off" ? "Ask out loud" : voice === "writing" ? "Writing down what you said" : "Stop listening"}>
              {voice === "listening" ? <Square className="ask-box-stop" size={12} aria-hidden="true" /> : <Mic size={18} strokeWidth={1.75} aria-hidden="true" />}
            </button>
          )}
          <input
            ref={field}
            type="text"
            value={question}
            onChange={event => change(event.target.value)}
            aria-label="Ask about Isaac’s work"
            maxLength={500}
            autoComplete="off"
            enterKeyHint="send"
          />
          {!question && <span className="ask-box-prompt" data-still={voice !== "off" || undefined} aria-hidden="true"><span key={shown}>{shown}</span></span>}
          <button type="submit" disabled={busy || !question.trim()} aria-label="Ask" aria-busy={busy}>
            <ArrowUp size={18} aria-hidden="true" />
          </button>
        </form>
      </div>
      <p className="ask-box-note" role="alert">{note}</p>
      <span className="sr-only" role="log">{voice === "listening" ? "Listening. Pause to finish." : ""}</span>
      <div className="ask-box-answer" role="status" aria-live="polite" aria-busy={busy}>
        {answer && <div key={answer.id}>
          <p>{answer.text}</p>
          {answer.source?.url && <Link to={answer.source.url}>Read more <ArrowRight size={14} aria-hidden="true" /></Link>}
          <button type="button" className="ask-box-close" aria-label="Close answer" onClick={() => change("")}><X size={18} aria-hidden="true" /></button>
        </div>}
      </div>
    </section>
  );
}
