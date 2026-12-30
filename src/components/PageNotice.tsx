import { useSidebarState } from "@/lib/siteChrome";
import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import Sidebar from './Sidebar';
import SiteHeader from './SiteHeader';

export default function PageNotice({ title, children, href = '/', action = 'Return home', onRetry }: {
  title: string; children: ReactNode; href?: string; action?: string; onRetry?: () => void;
}) {
  const [menu, setMenu] = useSidebarState();
  const toggleMenu = () => setMenu(value => !value);
  return <div className="min-h-screen bg-background text-foreground">
    <Sidebar open={menu} onToggle={toggleMenu} onClose={() => setMenu(false)} showToggle={false} />
    <main className="site-notice beside-menu">
      <section><h1 className="starts-page">{title}</h1><p>{children}</p><div className="site-notice-actions"><Link to={href}>{action}</Link>{onRetry && <button onClick={onRetry}>Try again</button>}</div></section>
    </main>
    <SiteHeader open={menu} onToggle={toggleMenu} />
  </div>;
}
