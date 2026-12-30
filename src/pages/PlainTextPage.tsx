import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import CopyButton from '@/components/CopyButton';
import { PLAIN_TEXT } from '@/lib/agentPages.mjs';
import AgentPage from './AgentPage';
import { FilePicture } from './plain-text/FilePicture';
import { Outline } from './plain-text/Outline';
import { outline, type Entry } from './plain-text/entries';
import { parse } from './plain-text/parse';
import { pictureFor } from './plain-text/pictures';
import { PlainFile } from './plain-text/PlainFile';
import './plain-text/plain-text.css';

/** The whole site as the one Markdown file the build writes, as a document: an outline, two views, and a copy of any part.
    `?take=point` is the other prototype, where the passage under the pointer turns back into the site. */
export default function PlainTextPage() {
  const [text, setText] = useState('');
  const [failed, setFailed] = useState(false);
  const [params] = useSearchParams();
  const way = params.get('take') === 'point' ? 'point' : 'document';
  const [line, setLine] = useState<number | null>(null);
  const [reading, setReading] = useState(false);
  const contents = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const request = new AbortController();
    fetch(PLAIN_TEXT.file, { signal: request.signal })
      .then(response => response.ok ? response.text() : Promise.reject(new Error(String(response.status))))
      .then(setText)
      .catch(() => { if (!request.signal.aborted) setFailed(true); });
    return () => request.abort();
  }, []);
  const blocks = useMemo(() => text ? parse(text) : [], [text]);
  const pages = useMemo(() => outline(blocks), [blocks]);
  const entries = useMemo(() => new Map(pages.flatMap(page => [page, ...page.parts]).map(entry => [entry.index, entry])), [pages]);
  const picture = useMemo(() => line === null || !blocks[line] ? null : pictureFor(blocks[line]), [blocks, line]);
  const show = (id: string, smooth: boolean) => {
    const target = document.getElementById(id);
    if (target) scrollTo({ top: target.getBoundingClientRect().top + scrollY - 84, behavior: smooth && !matchMedia('(prefers-reduced-motion: reduce)').matches ? 'smooth' : 'auto' });
  };
  // A link to one part opens there once the file is in.
  useEffect(() => { if (blocks.length && location.hash) show(decodeURIComponent(location.hash.slice(1)), false); }, [blocks]);
  const go = (entry: Entry) => {
    if (contents.current) contents.current.open = false;
    history.replaceState(history.state, '', `#${entry.id}`);
    show(entry.id, true);
    document.getElementById(entry.id)?.focus({ preventScroll: true });
  };
  const size = text && `${Math.round(new Blob([text]).size / 1000)} KB, about ${(Math.round(text.length / 400) * 100).toLocaleString('en-US')} tokens`;
  const actions = <>
    {text && <CopyButton text={text} label="the whole site" />}
    <a className="agent-action" href={PLAIN_TEXT.file}>site.md</a>
  </>;
  return (
    <AgentPage section="plain-text" pane={<div className="file-pane">{way === 'point' ? <FilePicture picture={picture} /> : <Outline pages={pages} line={line} onGo={go} />}</div>}>
      <div className="agent-title">
        <h1 className="starts-page">{PLAIN_TEXT.label}</h1>
        {way === 'point' && <div className="agent-actions">{actions}</div>}
      </div>
      <p className="agent-intro">This whole site in one file. Copy it, or give the link to your AI.</p>
      {way === 'document' && <>
        <div className="file-bar">
          <div className="file-views" role="group" aria-label="View">
            <button type="button" aria-pressed={!reading} onClick={() => setReading(false)}>Markdown</button>
            <button type="button" aria-pressed={reading} onClick={() => setReading(true)}>Reading</button>
          </div>
          <span className="file-size">{size}</span>
          {actions}
        </div>
        <details className="file-contents" ref={contents}><summary>Contents<ChevronDown size={18} strokeWidth={1.5} aria-hidden="true" /></summary><Outline pages={pages} line={line} onGo={go} /></details>
      </>}
      {failed ? <p className="agent-note">The file didn’t load. <a href={PLAIN_TEXT.file}>Open it directly</a></p>
        : <div aria-busy={!text}>{text && <PlainFile key={way} blocks={blocks} way={way} reading={reading} entries={entries} onLine={setLine} />}</div>}
    </AgentPage>
  );
}
