import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import CopyButton from '@/components/CopyButton';
import { useIsMobile } from '@/hooks/use-mobile';
import { PLAIN_TEXT } from '@/lib/agentPages.mjs';
import AgentPage from './AgentPage';
import { FilePicture } from './plain-text/FilePicture';
import { Overview } from './plain-text/Overview';
import { parse } from './plain-text/parse';
import { pictureFor } from './plain-text/pictures';
import { PlainFile, type Way } from './plain-text/PlainFile';
import './plain-text/plain-text.css';

/** Three takes to compare. Remove the switch, and the takes not picked, once one is chosen. */
const TAKES: { way: Way; name: string }[] = [{ way: 'point', name: 'Point' }, { way: 'scroll', name: 'Scroll' }, { way: 'overview', name: 'Overview' }];

/** The whole site as the one Markdown file the build writes. Passages turn back into the designed site in place. */
export default function PlainTextPage() {
  const [text, setText] = useState('');
  const [failed, setFailed] = useState(false);
  const [params, setParams] = useSearchParams();
  const way = TAKES.find(take => take.way === params.get('take'))?.way ?? 'point';
  const [line, setLine] = useState<number | null>(null);
  const [hinted, setHinted] = useState<number | null>(null);
  const [picked, setPicked] = useState<number | null>(null);
  useEffect(() => {
    const request = new AbortController();
    fetch(PLAIN_TEXT.file, { signal: request.signal })
      .then(response => response.ok ? response.text() : Promise.reject(new Error(String(response.status))))
      .then(setText)
      .catch(() => { if (!request.signal.aborted) setFailed(true); });
    return () => request.abort();
  }, []);
  const blocks = useMemo(() => text ? parse(text) : [], [text]);
  const phone = useIsMobile();
  // Scrolling by hand lets go of the passage picked in the overview.
  useEffect(() => {
    if (picked === null) return;
    const release = () => setPicked(null);
    addEventListener('wheel', release, { passive: true, once: true });
    addEventListener('touchmove', release, { passive: true, once: true });
    return () => { removeEventListener('wheel', release); removeEventListener('touchmove', release); };
  }, [picked]);
  const picture = useMemo(() => line === null || !blocks[line] ? null : pictureFor(blocks[line]), [blocks, line]);
  const first = (group: number | null) => group === null ? null : blocks.findIndex(block => block.group === group);
  const go = (group: number) => {
    const index = first(group)!;
    setPicked(index);
    const top = document.querySelector(`.file-block[data-index="${index}"]`)!.getBoundingClientRect().top + scrollY;
    scrollTo({ top: top - innerHeight * .2, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  };
  const overview = way === 'overview' && blocks.length > 0 && (
    <Overview blocks={blocks} lit={hinted ?? (line === null ? null : blocks[line].group)} onPoint={setHinted} onPick={go} />
  );
  return (
    <AgentPage section="plain-text" pane={<div className="file-pane">{way === 'overview' ? !phone && overview : <FilePicture picture={picture} />}</div>}>
      <div className="agent-title">
        <h1 className="starts-page">{PLAIN_TEXT.label}</h1>
        <div className="agent-actions">
          {text && <CopyButton text={text} label="the whole site" />}
          <a className="agent-action" href={PLAIN_TEXT.file}>site.md</a>
        </div>
      </div>
      <p className="agent-intro">This whole site in one file. Copy it, or give the link to your AI.</p>
      {phone && overview}
      {failed ? <p className="agent-note">The file didn’t load. <a href={PLAIN_TEXT.file}>Open it directly</a></p>
        : <div aria-busy={!text}>{text && <PlainFile key={way} blocks={blocks} way={way} picked={hinted === null ? picked : first(hinted)} onLine={setLine} />}</div>}
      <nav className="file-takes" aria-label="Prototypes">
        {TAKES.map(take => <button key={take.way} type="button" aria-pressed={take.way === way} onClick={() => { setPicked(null); setLine(null); setParams({ take: take.way }, { replace: true, preventScrollReset: true }); }}>{take.name}</button>)}
      </nav>
    </AgentPage>
  );
}
