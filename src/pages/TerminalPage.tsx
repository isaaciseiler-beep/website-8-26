import { type ReactNode, useEffect, useRef, useState } from 'react';
import { ChevronRight } from 'lucide-react';
import CopyButton from '@/components/CopyButton';
import { API_EXAMPLE, apps, endpoints, files, LIMITS, MCP_URL, mcpCommands, mcpLinks, mcpTools, TERMINAL } from '@/lib/agentPages.mjs';
import AgentPage from './AgentPage';
import AppLogo, { type AppMark } from './setup/AppLogo';
import './setup/setup.css';

/** A browser never says that nothing answered a link. If the window still has focus after this long, nothing did. */
const NO_ANSWER_MS = 1600;
const onPhone = () => window.matchMedia?.('(hover: none) and (pointer: coarse)').matches ?? false;
const web = (href: string) => href.startsWith('https:') ? { target: '_blank', rel: 'noopener noreferrer' } : {};

function Command({ text, label }: { text: string; label: string }) {
  return <div className="setup-command"><code>{text}</code><CopyButton text={text} label={label} /></div>;
}

function Reference({ rows, inputs }: { rows: { name: string; input?: string; about: string }[]; inputs: string }) {
  return (
    <table className="setup-table">
      <thead className="sr-only"><tr><th>Name</th><th>What it returns</th><th>{inputs}</th></tr></thead>
      <tbody>{rows.map(({ name, input, about }) => <tr key={name}><th scope="row"><code>{name}</code></th><td>{about}</td><td><code>{input}</code></td></tr>)}</tbody>
    </table>
  );
}

/** The long lists stay folded, one quiet line each. */
function More({ label, children }: { label: string; children: ReactNode }) {
  return <details className="setup-more"><summary>{label}<ChevronRight strokeWidth={1.65} aria-hidden="true" /></summary>{children}</details>;
}

/** Pick an app and the question is already typed. Everything a developer needs is underneath, and all of it is real. */
export default function TerminalPage() {
  const [phone] = useState(onPhone);
  const [silent, setSilent] = useState('');
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const listen = (id: string) => {
    window.clearTimeout(timer.current);
    setSilent('');
    timer.current = window.setTimeout(() => { if (document.hasFocus()) setSilent(id); }, NO_ANSWER_MS);
  };
  // A phone can't open a terminal, so its own apps come first there.
  const shown = phone ? [...apps].sort((a, b) => Number(Boolean(a.desktop)) - Number(Boolean(b.desktop))) : apps;

  return (
    <AgentPage section="terminal">
      <h1 className="starts-page">{TERMINAL.label}</h1>
      <p className="agent-intro">Open your own AI with the first question already typed.</p>

      <ul className="setup-apps">
        {shown.map(({ id, mark, name, opens, href, command, desktop }) => (
          <li key={id} id={id}>
            <AppLogo mark={mark as AppMark} />
            <div className="setup-app">
              <h2>{name}</h2>
              <p role="status">{silent === id ? 'Nothing opened? Use the command.' : phone && desktop ? 'On a computer' : opens}</p>
            </div>
            {!(phone && desktop) && <a className="setup-open" href={href} {...web(href)} onClick={desktop ? () => listen(id) : undefined} aria-label={`Open ${name}`}>Open<ChevronRight strokeWidth={1.65} aria-hidden="true" /></a>}
            {command && !phone && <Command text={command} label={`the ${name} command`} />}
          </li>
        ))}
      </ul>

      <section id="mcp">
        <h2>MCP</h2>
        <Command text={MCP_URL} label="the server address" />
        <p className="setup-note">Read-only, with no sign-in. Add it to {mcpLinks.map(({ name, href }, index) => <span key={name}>{index > 0 && (index === mcpLinks.length - 1 ? ', or ' : ', ')}<a href={href} {...web(href)}>{name}</a></span>)}.</p>
        <More label="Commands for Claude Code and Codex">{mcpCommands.map(({ name, command }) => <Command key={name} text={command} label={`the ${name} command`} />)}</More>
        <More label={`All ${mcpTools.length} tools`}><Reference rows={mcpTools} inputs="Inputs" /></More>
      </section>

      <section id="api">
        <h2>API</h2>
        <Command text={API_EXAMPLE.command} label="the request" />
        <pre className="setup-response" aria-label="What it returns">{API_EXAMPLE.response}</pre>
        <p className="setup-note">{LIMITS}</p>
        <More label={`All ${endpoints.length} endpoints`}><Reference rows={endpoints} inputs="Parameters" /></More>
      </section>

      <section id="files">
        <h2>Files</h2>
        <table className="setup-table setup-files"><tbody>{files.map(({ name, about }) => <tr key={name}><th scope="row"><a href={name}><code>{name}</code></a></th><td>{about}</td></tr>)}</tbody></table>
      </section>
    </AgentPage>
  );
}
