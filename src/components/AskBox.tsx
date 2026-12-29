import { type FormEvent, useEffect, useRef, useState } from "react";
import { ArrowRight, ArrowUp, X } from "lucide-react";
import { Link } from "react-router-dom";
import { askSiteAssistant, type ChatSource } from "@/lib/chatClient";
import "./ask-box.css";

type Answer = { id: number; text: string; source?: ChatSource };

// Long enough for the card to reach its darkest grey, even when the answer is instant.
const MIN_THINKING = 900;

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
  const pressed = useRef(false);
  const asked = useRef(0);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);

  const ask = async (text: string) => {
    const content = text.trim();
    if (!content || busy) return;
    setQuestion(content);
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
  const change = (text: string) => { setQuestion(text); if (!text && !busy) setAnswer(null); };

  const active = busy || Boolean(question) || Boolean(answer);

  return (
    <section className="ask-box" data-active={active || undefined} aria-label="Ask about Isaac">
      <div className={`ask-box-card${busy ? " is-thinking" : ""}`}>
        <form className={`ask-box-form${keyboard ? " is-keyboard" : ""}`} onSubmit={submit}
          onPointerDown={() => { pressed.current = true; setKeyboard(false); }}
          onFocus={event => {
            // Browsers treat a clicked text field as keyboard focus, so tell the two apart here.
            if (event.target instanceof HTMLInputElement && !pressed.current) setKeyboard(true);
            pressed.current = false;
          }}
          onBlur={() => { pressed.current = false; setKeyboard(false); }}>
          <span className="ask-box-shade" aria-hidden="true" />
          <input
            type="text"
            value={question}
            onChange={event => change(event.target.value)}
            aria-label="Ask about Isaac’s work"
            maxLength={500}
            autoComplete="off"
            enterKeyHint="send"
          />
          {!question && <span key={prompt} className="ask-box-prompt" aria-hidden="true">{prompt}</span>}
          <button type="submit" disabled={busy || !question.trim()} aria-label="Ask" aria-busy={busy}>
            <ArrowUp size={18} aria-hidden="true" />
          </button>
        </form>
      </div>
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
