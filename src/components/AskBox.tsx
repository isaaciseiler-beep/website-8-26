import { type FormEvent, useEffect, useRef, useState } from "react";
import { ArrowRight, ArrowUp, LoaderCircle } from "lucide-react";
import { Link } from "react-router-dom";
import { askSiteAssistant, type ChatSource } from "@/lib/chatClient";
import "./ask-box.css";

type Answer = { text: string; source?: ChatSource };

// One question, one short written answer. The API key stays in /api/chat.
export default function AskBox() {
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState<Answer | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);

  const ask = async (event: FormEvent) => {
    event.preventDefault();
    const content = question.trim();
    if (!content || busy) return;
    setBusy(true);
    setError("");
    try {
      const result = await askSiteAssistant([{ role: "user", content }]);
      if (!mounted.current) return;
      setAnswer({ text: result.message ?? "", source: result.sources?.find(source => source.url?.startsWith("/")) });
    } catch {
      if (!mounted.current) return;
      setAnswer(null);
      setError("Something went wrong. Please try again.");
    } finally {
      if (mounted.current) setBusy(false);
    }
  };

  return (
    <section className="ask-box photos-shell" aria-label="Ask about Isaac">
      <div className="ask-box-column">
        <form className="ask-box-form" onSubmit={ask}>
          <input
            type="text"
            value={question}
            onChange={event => setQuestion(event.target.value)}
            placeholder="Ask about Isaac’s work"
            aria-label="Ask about Isaac’s work"
            maxLength={500}
            autoComplete="off"
            enterKeyHint="send"
          />
          <button type="submit" disabled={busy || !question.trim()} aria-label="Ask" aria-busy={busy}>
            {busy ? <LoaderCircle className="ask-box-spinner" size={18} aria-hidden="true" /> : <ArrowUp size={18} aria-hidden="true" />}
          </button>
        </form>
        <div className="ask-box-answer" role="status" aria-live="polite" data-busy={busy || undefined}>
          {error ? <p>{error}</p> : answer && <div key={answer.text}>
            {answer.text.split("\n").filter(line => line.trim()).map((line, index) => <p key={index}>{line}</p>)}
            {answer.source?.url && <Link to={answer.source.url}>Read more <ArrowRight size={14} aria-hidden="true" /></Link>}
          </div>}
        </div>
      </div>
    </section>
  );
}
