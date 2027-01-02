import AskBox from '@/components/AskBox';
import Sidebar from '@/components/Sidebar';
import SiteHeader from '@/components/SiteHeader';
import { useIsMobile } from '@/hooks/use-mobile';
import { useSidebarState } from '@/lib/siteChrome';
import { WORK_SETS } from '@/lib/suggestions';
import WorkRow from './work/WorkRow';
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
          <AskBox suggestions={WORK_SETS} />
        </div></div>
        <main className="work-page" aria-label="Work">
          <h1 className="sr-only">Work</h1>
          <ul className="work-list">
            {workRows.map(project => <WorkRow key={project.id} project={project} />)}
          </ul>
        </main>
      </div>
      <SiteHeader open={sidebarOpen} onToggle={toggleSidebar} />
    </div>
  );
}
