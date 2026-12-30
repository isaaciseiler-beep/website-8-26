import { useSidebarState } from "@/lib/siteChrome";
import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useIsMobile } from '@/hooks/use-mobile';
import '@/pages/home/home.css';
import AskBox from './AskBox';
import Sidebar from './Sidebar';
import SiteHeader from './SiteHeader';

export default function PageNotice({ title, children, href = '/', action = 'Return home', onRetry, chat }: {
  title: string; children: ReactNode; href?: string; action?: string; onRetry?: () => void;
  /** The question box beside it, as on every page. Left off when the page itself has failed. */
  chat?: boolean;
}) {
  const [menu, setMenu] = useSidebarState();
  const toggleMenu = () => setMenu(value => !value);
  const covered = !useIsMobile() && menu;
  return <div className="home">
    <Sidebar open={menu} onToggle={toggleMenu} onClose={() => setMenu(false)} showToggle={false} />
    <div className="home-page">
    {chat && <div className="home-pane" {...(covered ? { inert: "" } : {})}><div className="home-pane-inner"><AskBox /></div></div>}
    <main className="site-notice beside-menu">
      <section><h1 className="starts-page">{title}</h1><p>{children}</p><div className="site-notice-actions"><Link to={href}>{action}</Link>{onRetry && <button onClick={onRetry}>Try again</button>}</div></section>
    </main>
    </div>
    <SiteHeader open={menu} onToggle={toggleMenu} />
  </div>;
}
