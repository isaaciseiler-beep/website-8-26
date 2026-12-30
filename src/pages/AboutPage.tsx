import { Link } from 'react-router-dom';
import AskBox from '@/components/AskBox';
import Sidebar from '@/components/Sidebar';
import SiteHeader from '@/components/SiteHeader';
import { useIsMobile } from '@/hooks/use-mobile';
import { useSidebarState } from '@/lib/siteChrome';
import { PROFILE_BIO } from '@/lib/siteIdentity.mjs';
import { education, honors, roles, type Line } from './home/homeContent';
import './home/home.css';
import './about-page.css';

/** The résumé as plain text, with formal names. */
function Lines({ title, lines }: { title: string; lines: Line[] }) {
  return (
    <section>
      <h2>{title}</h2>
      <ul>
        {lines.map(({ name, full, detail, years, href }) => (
          <li key={name}>
            <span>
              {href ? <Link to={href}>{full ?? name}</Link> : full ?? name}
              {detail && <span className="about-quiet">{detail}</span>}
            </span>
            {years && <span className="about-quiet">{years}</span>}
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function AboutPage() {
  const [sidebarOpen, setSidebarOpen] = useSidebarState();
  const offset = !useIsMobile() && sidebarOpen;
  const toggleSidebar = () => setSidebarOpen(open => !open);

  return (
    <div className="home">
      <Sidebar open={sidebarOpen} onToggle={toggleSidebar} onClose={() => setSidebarOpen(false)} activeSection="about" showToggle={false} />
      <div className="home-page">
        <div className="home-pane" {...(offset ? { inert: "" } : {})}><div className="home-pane-inner">
          <AskBox prompt="Ask about Isaac" question="Who is Isaac?" />
        </div></div>
        <main className="about-page">
          <h1>About</h1>
          <div className="about-bio">
            {PROFILE_BIO.map(paragraph => <p key={paragraph}>{paragraph}</p>)}
          </div>
          <Lines title="Experience" lines={roles} />
          <Lines title="Education" lines={education} />
          <Lines title="Honors" lines={honors} />
        </main>
      </div>
      <SiteHeader open={sidebarOpen} onToggle={toggleSidebar} />
    </div>
  );
}
