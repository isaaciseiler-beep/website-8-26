import { Link } from 'react-router-dom';
import CopyButton from '@/components/CopyButton';
import { PLAIN_TEXT, sections, SKILL_FILE, TERMINAL } from '@/lib/agentPages.mjs';
import AgentPage from './AgentPage';

/** Every way to reach the site from a visitor's own agent. */
export default function TerminalPage() {
  return (
    <AgentPage section="terminal">
      <h1 className="starts-page">{TERMINAL.label}</h1>
      <p className="agent-intro">Chat with this site from your own agent. Pick yours, or read the whole thing as <Link to={PLAIN_TEXT.path}>plain text</Link>.</p>
      {sections.map(({ name, commands, note }) => (
        <section key={name}>
          <h2>{name}</h2>
          <p className="agent-note">{note}</p>
          {commands.map(command => (
            <div className="agent-command" key={command}><code>{command}</code><CopyButton text={command} label={command} /></div>
          ))}
        </section>
      ))}
      <p className="agent-links"><a href={SKILL_FILE}>Read the skill</a><a href="/openapi.json">API description</a></p>
    </AgentPage>
  );
}
