import type { ReactNode } from 'react';
import AskBox from '@/components/AskBox';
import Sidebar from '@/components/Sidebar';
import SiteHeader from '@/components/SiteHeader';
import { useIsMobile } from '@/hooks/use-mobile';
import { useSidebarState } from '@/lib/siteChrome';
import './home/home.css';
import './agent-pages.css';

/** The shell that Plain text and Terminal share: the AI pane on the left, the page beside it. */
export default function AgentPage({ section, pane, children }: { section: string; pane?: ReactNode; children: ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useSidebarState();
  const offset = !useIsMobile() && sidebarOpen;
  const toggleSidebar = () => setSidebarOpen(open => !open);
  return (
    <div className="home">
      <Sidebar open={sidebarOpen} onToggle={toggleSidebar} onClose={() => setSidebarOpen(false)} activeSection={section} showToggle={false} />
      <div className="home-page">
        <div className="home-pane" {...(offset ? { inert: "" } : {})}><div className="home-pane-inner">
          {pane}
          <AskBox prompt="Ask about Isaac" question="Who is Isaac?" />
        </div></div>
        <main className="agent-page">{children}</main>
      </div>
      <SiteHeader open={sidebarOpen} onToggle={toggleSidebar} />
    </div>
  );
}
