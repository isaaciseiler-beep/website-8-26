import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import AskBox from '@/components/AskBox';
import Sidebar from '@/components/Sidebar';
import SiteHeader from '@/components/SiteHeader';
import '@/components/picture-loading.css';
import { useIsMobile } from '@/hooks/use-mobile';
import { useMotionPreference } from '@/hooks/useMotionPreference';
import { startPointers } from '@/lib/pointers';
import { useSidebarState } from '@/lib/siteChrome';
import './home/home.css';
import './not-found.css';

const PAGES = [['/', 'Home'], ['/work', 'Work'], ['/photos', 'Photos'], ['/about', 'About']];

export default function NotFound() {
  const [menu, setMenu] = useSidebarState();
  const toggleMenu = () => setMenu(value => !value);
  const covered = !useIsMobile() && menu;
  const still = useMotionPreference();
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => startPointers(canvas.current!, still), [still]);
  // The page's own title. SiteMetadata sets the next one when the visitor moves on.
  useEffect(() => { document.title = 'Page not found | Isaac Seiler'; }, []);

  return <div className="home">
    <Sidebar open={menu} onToggle={toggleMenu} onClose={() => setMenu(false)} showToggle={false} />
    <div className="home-page">
      <div className="home-pane" {...(covered ? { inert: '' } : {})}><div className="home-pane-inner"><AskBox /></div></div>
      <main className="not-found">
        <canvas ref={canvas} aria-hidden="true" />
        <div className="not-found-foot">
          <h1>Page not found</h1>
          <nav aria-label="Main pages">{PAGES.map(([href, name]) => <Link key={href} to={href}>{name}</Link>)}</nav>
        </div>
      </main>
    </div>
    <SiteHeader open={menu} onToggle={toggleMenu} />
  </div>;
}
