import { type FormEvent, type KeyboardEvent, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { askSiteAssistant, MAX_TEXTS } from '@/lib/chatClient';
import { CONTACT_EMAIL } from '@/lib/site';

interface Sample { question?: string; answer: string }
interface Turn { id: number; question: string; answer?: string; link?: { title: string; url: string }; failed?: boolean }

/** Time between one word of an answer and the next. */
const WORD_MS = 34;
const FADE_MS = 260;
/** The roll has to rest this long before a new session begins. */
const REST_MS = 520;
const wait = (time: number) => new Promise(resolve => window.setTimeout(resolve, time));
const readingOut = (text: string) => text.split(' ').length * WORD_MS + FADE_MS;

/** The conversation outlives the page, so following a link and coming back keeps it. */
let kept: Turn[] = [];
export const forgetSession = () => { kept = []; };

/** Every word has its place from the start, so nothing shifts as they appear. */
const Answer = ({ text, still }: { text: string; still: boolean }) => (
  <p className="terminal-answer">{still ? text : text.split(' ').map((word, index) => <span key={index} style={{ animationDelay: `${index * WORD_MS}ms` }}>{word} </span>)}</p>
);
const Asked = ({ text, typing }: { text: string; typing?: number }) => (
  <p className="terminal-asked"><span className="terminal-mark" aria-hidden="true">›</span>
    {typing === undefined ? <span>{text}</span> : <span>{text.slice(0, typing)}<span className="terminal-caret" data-busy="" /><span className="terminal-unsaid">{text.slice(typing)}</span></span>}
  </p>
);

/** A short session plays under the command, then the prompt belongs to the visitor. Once they ask something, it is theirs to keep. */
export default function Session({ index, sample, paused, reduced }: { index: number; sample: Sample; paused: boolean; reduced: boolean }) {
  const [turns, setTurns] = useState<Turn[]>(() => kept);
  const [old] = useState(() => new Set(kept.map(turn => turn.id)));
  const [draft, setDraft] = useState('');
  const [at, setAt] = useState(0);
  const [focused, setFocused] = useState(false);
  const [busy, setBusy] = useState(false);
  const [playing, setPlaying] = useState<{ sample: Sample; typed: number; stage: 'typing' | 'answer' | 'done'; leaving?: boolean; still?: boolean } | null>(null);
  const field = useRef<HTMLTextAreaElement>(null);
  const log = useRef<HTMLDivElement>(null);
  const run = useRef(0);
  const mounted = useRef(true);
  const own = turns.length > 0;

  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  useEffect(() => { kept = turns.filter(turn => turn.answer && !turn.failed); }, [turns]);

  useEffect(() => {
    const number = run.current += 1;
    const over = () => run.current !== number;
    if (own) return;
    if (reduced) { setPlaying({ sample, typed: 0, stage: 'done', still: true }); return; }
    void (async () => {
      setPlaying(before => before && { ...before, leaving: true });
      await wait(REST_MS);
      if (over()) return;
      const question = sample.question ?? '';
      for (let typed = 0; question && typed <= question.length; typed += 1) {
        setPlaying({ sample, typed, stage: 'typing' });
        // Hands pause between words.
        await wait(question[typed - 1] === ' ' ? 74 : 26 + typed * 7 % 17);
        if (over()) return;
      }
      if (question) await wait(340);
      if (over()) return;
      setPlaying({ sample, typed: question.length, stage: 'answer' });
      await wait(readingOut(sample.answer));
      if (!over()) setPlaying({ sample, typed: question.length, stage: 'done' });
    })();
    return () => { run.current += 1; };
    // Each stop on the roll has one session.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, own, reduced]);

  /** The visitor doesn't have to wait for the session to finish. */
  const finish = () => {
    if (own || playing?.stage === 'done' && !playing.leaving) return;
    run.current += 1;
    setPlaying({ sample, typed: 0, stage: 'done', still: true });
  };
  const latestFinish = useRef(finish);
  latestFinish.current = finish;

  // The cursor is already blinking, so typing anywhere on the page lands here.
  useEffect(() => {
    if (paused) return;
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey || event.key.length !== 1 || event.key === ' ') return;
      if ((event.target as HTMLElement).closest('input,textarea,[contenteditable=true],[role=dialog]')) return;
      field.current?.focus({ preventScroll: true });
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [paused]);

  // The end of the conversation stays in view.
  useLayoutEffect(() => {
    const element = log.current;
    if (element && element.scrollHeight > element.clientHeight) element.scrollTo?.({ top: element.scrollHeight, behavior: reduced ? 'instant' : 'smooth' });
  }, [turns, draft, playing?.stage, reduced]);

  const caret = () => { const input = field.current; if (input) setAt(input.selectionEnd ?? input.value.length); };
  const ask = async (event?: FormEvent) => {
    event?.preventDefault();
    const question = draft.trim();
    if (!question || busy) return;
    setDraft('');
    setAt(0);
    if (/^clear$/i.test(question)) { setTurns([]); return; }
    const id = Date.now();
    const before = turns.filter(turn => turn.answer && !turn.failed).slice(1 - MAX_TEXTS);
    setTurns([...turns, { id, question }]);
    setBusy(true);
    let next: Partial<Turn>;
    try {
      const messages = [...before.flatMap(turn => [{ role: 'user' as const, content: turn.question }, { role: 'assistant' as const, content: turn.answer! }]), { role: 'user' as const, content: question }];
      const [result] = await Promise.all([askSiteAssistant(messages, undefined, { brief: true }), wait(620)]);
      const card = result.previews?.[0];
      next = result.contact === 'form' ? { answer: `Write to Isaac at ${CONTACT_EMAIL}.`, link: { title: 'Email Isaac', url: `mailto:${CONTACT_EMAIL}` } }
        : { answer: result.message!.replace(/\s+/g, ' ').trim(), link: card && { title: card.title, url: card.url } };
    } catch {
      next = { answer: 'That didn’t go through. Try it again.', failed: true };
    }
    if (!mounted.current) return;
    setTurns(all => all.map(turn => turn.id === id ? { ...turn, ...next } : turn));
    await wait(reduced ? 0 : readingOut(next.answer!));
    if (mounted.current) setBusy(false);
  };
  const key = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.nativeEvent.isComposing) { event.preventDefault(); void ask(); }
  };

  const ready = !busy && (own || playing?.stage === 'done' && !playing.leaving);
  return (
    <div className="terminal-session" ref={log} onClick={event => { if (ready && !(event.target as Element).closest('a') && !window.getSelection()?.toString()) field.current?.focus({ preventScroll: true }); }}>
      {!own && playing && (
        <div className="terminal-turn" key={index} data-leaving={playing.leaving || undefined}>
          {playing.sample.question && <Asked text={playing.sample.question} typing={playing.stage === 'typing' ? playing.typed : undefined} />}
          {playing.stage !== 'typing' && <Answer text={playing.sample.answer} still={Boolean(playing.still)} />}
        </div>
      )}
      <div role="log" aria-label="Your session">
        {turns.map(turn => (
          <div className="terminal-turn" key={turn.id}>
            <Asked text={turn.question} />
            {turn.answer ? <>
              <Answer text={turn.answer} still={reduced || old.has(turn.id)} />
              {turn.link && <p className="terminal-link" style={reduced || old.has(turn.id) ? { animation: 'none' } : { animationDelay: `${turn.answer.split(' ').length * WORD_MS}ms` }}>
                {turn.link.url.startsWith('/') ? <Link to={turn.link.url}>{turn.link.title}<ChevronRight strokeWidth={1.65} aria-hidden="true" /></Link>
                  : <a href={turn.link.url} {...(turn.link.url.startsWith('http') ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>{turn.link.title}<ChevronRight strokeWidth={1.65} aria-hidden="true" /></a>}
              </p>}
            </> : <p className="terminal-answer"><span className="terminal-caret" role="img" aria-label="Writing an answer" /></p>}
          </div>
        ))}
      </div>
      <form className="terminal-prompt" data-ready={ready || undefined} data-focused={focused || undefined} onSubmit={ask}>
        <span className="terminal-mark" aria-hidden="true">›</span>
        <span className="terminal-field">
          <span className="terminal-typed" aria-hidden="true">{draft.slice(0, at)}<span className="terminal-caret" />{draft.slice(at)}{!draft && <span className="terminal-hint">{own ? 'Ask another' : 'Now you. Ask anything'}</span>}</span>
          <textarea ref={field} rows={1} value={draft} maxLength={300} aria-label="Ask about Isaac" autoComplete="off" autoCapitalize="none" spellCheck={false} enterKeyHint="send"
            onChange={event => { finish(); setDraft(event.target.value.replace(/\n/g, ' ')); setAt(event.target.selectionEnd); }}
            onSelect={caret} onKeyDown={key} onFocus={() => { setFocused(true); latestFinish.current(); }} onBlur={() => setFocused(false)} />
        </span>
      </form>
    </div>
  );
}
