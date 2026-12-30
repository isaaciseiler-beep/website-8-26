import { Link } from 'react-router-dom';
import AskBox from '@/components/AskBox';
import Sidebar from '@/components/Sidebar';
import SiteHeader from '@/components/SiteHeader';
import { useIsMobile } from '@/hooks/use-mobile';
import { useSidebarState } from '@/lib/siteChrome';
import { workRows } from './work/workRows';
import './home/home.css';
import './work-page.css';

export default function WorkPage() {
  const [sidebarOpen, setSidebarOpen] = useSidebarState();
  const offset = !useIsMobile() && sidebarOpen;
  const toggleSidebar = () => setSidebarOpen(open => !open);

  return (
    <div className="home">
      <Sidebar open={sidebarOpen} onToggle={toggleSidebar} onClose={() => setSidebarOpen(false)} showToggle={false} />
      <div className="home-page">
        <div className="home-pane" {...(offset ? { inert: "" } : {})}><div className="home-pane-inner">
          <AskBox prompt="Ask about Isaac’s work" />
        </div></div>
        <main className="work-page" aria-label="Work">
          <h1 className="sr-only">Work</h1>
          <ul className="work-list starts-page">
            {workRows.map(project => (
              <li key={project.id}>
                <Link className="work-item" to={project.href} state={{ fromWork: true }}>
                  <h2 className="work-item-title">{project.title}</h2>
                  <span className="work-item-line" aria-hidden="true" />
                  <span className="work-item-year">{project.year}</span>
                </Link>
              </li>
            ))}
          </ul>
        </main>
      </div>
      <SiteHeader open={sidebarOpen} onToggle={toggleSidebar} />
    </div>
  );
}
