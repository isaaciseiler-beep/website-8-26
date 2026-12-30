import { useEffect, useRef, useState } from 'react';
import Sidebar from '@/components/Sidebar';
import SiteHeader from '@/components/SiteHeader';
import { useMotionPreference } from '@/hooks/useMotionPreference';
import { commandsIn, sections, TERMINAL } from '@/lib/agentPages.mjs';
import { useSidebarState } from '@/lib/siteChrome';
import AgentRoll from './terminal/AgentRoll';
import Command from './terminal/Command';
import Session from './terminal/Session';
import './home/home.css';
import './terminal/terminal.css';

const NAMES = sections.map(({ name }) => name);

/** The page is the terminal: pick an agent, take its command, and try the thing it installs. The chat box steps aside, because this is one. */
export default function TerminalPage() {
  const [sidebarOpen, setSidebarOpen] = useSidebarState();
  const reduced = useMotionPreference();
  const [index, setIndex] = useState(0);
  const stage = useRef<HTMLElement>(null);
  const toggleSidebar = () => setSidebarOpen(open => !open);
  const { command, note, link, sample } = sections[index];

  // A phone's keyboard covers the foot of the page, so the terminal keeps to what is left above it.
  useEffect(() => {
    const view = window.visualViewport;
    const element = stage.current;
    if (!view || !element) return;
    const follow = () => {
      const open = element.contains(document.activeElement) && document.activeElement!.matches('textarea') && Math.abs(view.scale - 1) < .02 && document.documentElement.clientHeight - view.height > 120;
      element.toggleAttribute('data-keyboard', open);
      element.style.setProperty('--view', open ? `${Math.round(view.height)}px` : '');
      element.style.setProperty('--view-top', open ? `${Math.round(view.offsetTop)}px` : '');
    };
    view.addEventListener('resize', follow);
    view.addEventListener('scroll', follow);
    return () => { view.removeEventListener('resize', follow); view.removeEventListener('scroll', follow); };
  }, []);

  return (
    <div className="home">
      <Sidebar open={sidebarOpen} onToggle={toggleSidebar} onClose={() => setSidebarOpen(false)} activeSection="terminal" showToggle={false} />
      <div className="home-page">
        <main ref={stage} className="terminal">
          <header className="terminal-head">
            <h1 className="starts-page">{TERMINAL.label}</h1>
            <p>Chat with this site from your own agent.</p>
          </header>
          <AgentRoll names={NAMES} stage={stage} paused={sidebarOpen} reduced={reduced} onTurn={setIndex} />
          <div className="terminal-body">
            <Command command={command} reduced={reduced} />
            <p className="terminal-note" key={index}>{note}{link && <> <a href={link.href}>{link.label}</a></>}</p>
            <Session index={index} sample={sample} paused={sidebarOpen} reduced={reduced} />
          </div>
          {/* The screen shows one command at a time. Screen readers and agents get all of them. */}
          <section className="sr-only" aria-label="Every command">
            {sections.map(section => <div key={section.name}><h2>{section.name}</h2><p>{section.note}</p>{commandsIn(section).map(({ label, command: line }) => <p key={line}>{label && `${label}: `}<code>{line}</code></p>)}</div>)}
          </section>
        </main>
      </div>
      <SiteHeader open={sidebarOpen} onToggle={toggleSidebar} />
    </div>
  );
}
