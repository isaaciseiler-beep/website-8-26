import { type ReactNode, useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import CopyButton from '@/components/CopyButton';
import { API_EXAMPLE, apps, CLAUDE_CONNECTOR, details, endpoints, files, LIMITS, MCP_URL, mcpCommands, mcpTools, TERMINAL } from '@/lib/agentPages.mjs';
import AgentPage from './AgentPage';
import AppLogo, { type AppMark } from './setup/AppLogo';
import './setup/setup.css';

/** A browser never says that nothing answered a link. If the window still has focus after this long, nothing did. */
const NO_ANSWER_MS = 1600;
const onPhone = () => window.matchMedia?.('(hover: none) and (pointer: coarse)').matches ?? false;
const web = (href: string) => href.startsWith('https:') ? { target: '_blank', rel: 'noopener noreferrer' } : {};
const pasted = apps.filter(({ command }) => command);

function Command({ text, label }: { text: string; label: string }) {
  return <div className="setup-command"><code>{text}</code><CopyButton key={text} text={text} label={label} /></div>;
}

function Reference({ rows, inputs }: { rows: { name: string; input: string; about: string }[]; inputs: string }) {
  return (
    <table className="setup-table">
      <thead className="sr-only"><tr><th>Name</th><th>What it returns</th><th>{inputs}</th></tr></thead>
      <tbody>{rows.map(({ name, input, about }) => <tr key={name}><th scope="row"><code>{name}</code></th><td>{about}</td><td><code>{input}</code></td></tr>)}</tbody>
    </table>
  );
}

/** Nine tiles. Six open an app, three open their details underneath. All of it is real. */
export default function TerminalPage() {
  const { hash } = useLocation();
  const [phone] = useState(onPhone);
  const [open, setOpen] = useState('');
  const [paste, setPaste] = useState(pasted[0].id);
  const [note, setNote] = useState('');
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  // A link to #mcp, #api or #files arrives with that one open.
  useEffect(() => { if (details.some(({ id }) => `#${id}` === hash)) setOpen(hash.slice(1)); }, [hash]);

  const explain = (id: string, text: string) => {
    setOpen('');
    setNote(text);
    if (pasted.some(app => app.id === id)) setPaste(id);
  };
  const listen = (id: string, name: string) => {
    window.clearTimeout(timer.current);
    setNote('');
    timer.current = window.setTimeout(() => {
      if (document.hasFocus()) explain(id, pasted.some(app => app.id === id) ? `${name} didn’t open. Paste this in a terminal instead.` : `${name} didn’t open. It may not be installed here.`);
    }, NO_ANSWER_MS);
  };
  const panel = (id: string, children: ReactNode) => <section key={id} id={`${id}-details`} hidden={open !== id} aria-label={details.find(item => item.id === id)!.name}>{children}</section>;
  const command = pasted.find(({ id }) => id === paste)!;

  return (
    <AgentPage section="terminal">
      <h1 className="starts-page">{TERMINAL.label}</h1>
      <p className="agent-intro">Ask about Isaac in the AI you already use.</p>

      <ul className="setup-grid">
        {apps.map(({ id, mark, name, does, href, desktop }) => (
          <li key={id}>
            {phone && desktop
              ? <button type="button" onClick={() => explain(id, `${name} opens on a computer.`)}><AppLogo mark={mark as AppMark} />{name}</button>
              : <a href={href} title={does} {...web(href)} onClick={href.startsWith('https:') ? undefined : () => listen(id, name)}><AppLogo mark={mark as AppMark} />{name}</a>}
          </li>
        ))}
        {details.map(({ id, mark, name }) => (
          <li key={id}><button type="button" aria-expanded={open === id} aria-controls={`${id}-details`} onClick={() => { setNote(''); setOpen(open === id ? '' : id); }}><AppLogo mark={mark as AppMark} />{name}</button></li>
        ))}
      </ul>

      <div className="setup-under">
        <section hidden={Boolean(open)} aria-label="Install by command">
          <div className="setup-paste">
            <p role="status">{note || 'Or paste this in a terminal.'}</p>
            <div role="group" aria-label="Command for">{pasted.map(({ id, name }) => <button key={id} type="button" aria-pressed={paste === id} onClick={() => { setNote(''); setPaste(id); }}>{name}</button>)}</div>
          </div>
          <Command text={command.command!} label={`the ${command.name} command`} />
        </section>
        {panel('mcp', <>
          <Command text={MCP_URL} label="the server address" />
          <p className="setup-note">Read-only, with no sign-in. <a href={CLAUDE_CONNECTOR} {...web(CLAUDE_CONNECTOR)}>Add it to Claude</a>, or use a command.</p>
          {mcpCommands.map(({ name, command: line }) => <Command key={name} text={line} label={`the ${name} command`} />)}
          <Reference rows={mcpTools} inputs="Inputs" />
        </>)}
        {panel('api', <>
          <Command text={API_EXAMPLE.command} label="the request" />
          <pre className="setup-response" aria-label="What it returns">{API_EXAMPLE.response}</pre>
          <p className="setup-note">{LIMITS}</p>
          <Reference rows={endpoints} inputs="Parameters" />
        </>)}
        {panel('files', <table className="setup-table setup-files"><tbody>{files.map(({ name, about }) => <tr key={name}><th scope="row"><a href={name}><code>{name}</code></a></th><td>{about}</td></tr>)}</tbody></table>)}
      </div>
    </AgentPage>
  );
}
