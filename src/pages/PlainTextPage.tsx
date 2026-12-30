import { useEffect, useState } from 'react';
import CopyButton from '@/components/CopyButton';
import { PLAIN_TEXT } from '@/lib/agentPages.mjs';
import AgentPage from './AgentPage';

/** The whole site as the one Markdown file the build writes. */
export default function PlainTextPage() {
  const [text, setText] = useState('');
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const request = new AbortController();
    fetch(PLAIN_TEXT.file, { signal: request.signal })
      .then(response => response.ok ? response.text() : Promise.reject(new Error(String(response.status))))
      .then(setText)
      .catch(() => { if (!request.signal.aborted) setFailed(true); });
    return () => request.abort();
  }, []);
  return (
    <AgentPage section="plain-text">
      <div className="agent-title">
        <h1 className="starts-page">{PLAIN_TEXT.label}</h1>
        <div className="agent-actions">
          {text && <CopyButton text={text} label="the whole site" />}
          <a className="agent-action" href={PLAIN_TEXT.file}>site.md</a>
        </div>
      </div>
      <p className="agent-intro">This whole site in one file. Copy it, or give the link to your AI.</p>
      {failed ? <p className="agent-note">The file didn’t load. <a href={PLAIN_TEXT.file}>Open it directly</a></p> : <pre className="agent-file" aria-busy={!text}>{text}</pre>}
    </AgentPage>
  );
}
