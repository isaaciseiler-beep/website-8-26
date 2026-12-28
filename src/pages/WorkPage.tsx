import { useSidebarState } from "@/lib/siteChrome";
import { useNavigationMotion } from "@/hooks/useMotionPreference";
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import Sidebar from '@/components/Sidebar';
import SiteHeader from '@/components/SiteHeader';
import { useIsMobile } from '@/hooks/use-mobile';
import { hiddenProjectIds, orderProjectItemsForWork, projectItems, type ProjectItem } from '@/lib/siteContent';
import './work-page.css';

const projects = orderProjectItemsForWork(projectItems).filter(project => !hiddenProjectIds.has(project.id));

// Small local crops, framed so the resting circle lands on the subject.
const rowImages: Record<string, string> = {
  'artificial-intelligence-in-state-government-index': '/work-list/aiindex.webp',
  'fulbright-focus-group-sponsored-by-openai': '/work-list/chatlab.webp',
  'senior-thesis-local-journalism': '/work-list/ainews.webp',
  'boehringer-cares-foundation-rebrand-strategy-shift': '/work-list/bicares.webp',
  'openai-product-testing-and-feedback': '/work-list/chatgpt-100-chats.webp',
};

function WorkRow({ project }: { project: ProjectItem }) {
  return (
    <li>
      <Link className="work-item" state={{ fromWork: true }} to={`/projects/${project.id}`}>
        <h2 className="work-item-title">{project.title}</h2>
        <div className="work-item-stage">
          <p className="work-item-year">{project.year}</p>
          <div className="work-pill">
            <div className="work-pill-window">
              <div className="work-pill-picture">
                <img src={rowImages[project.id] ?? project.image} data-project={project.id} alt="" decoding="async" draggable={false} />
              </div>
            </div>
          </div>
          <ArrowRight className="work-item-arrow" strokeWidth={1.5} aria-hidden="true" />
        </div>
      </Link>
    </li>
  );
}

export default function WorkPage() {
  const [sidebarOpen, setSidebarOpen] = useSidebarState();
  const [searchOpen, setSearchOpen] = useState(false);
  const navigationMotion = useNavigationMotion(sidebarOpen || searchOpen);
  const isMobile = useIsMobile();
  const toggleSidebar = () => { setSearchOpen(false); setSidebarOpen(open => !open); };
  const openSearch = () => { setSidebarOpen(false); setSearchOpen(true); };
  const offset = !isMobile && (sidebarOpen || searchOpen);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Sidebar open={sidebarOpen} onToggle={toggleSidebar} onClose={() => setSidebarOpen(false)} onSearchOpen={openSearch} showToggle={false} />
      <motion.div
        animate={{ marginLeft: sidebarOpen && !isMobile ? 200 : 0, marginRight: searchOpen && !isMobile ? 200 : 0, width: offset ? 'calc(100% - 200px)' : '100%' }}
        transition={navigationMotion}
      >
        <main className="work-page photos-shell" aria-label="Work">
          <h1 className="sr-only">Work</h1>
          <ul className="work-list">
            {projects.map(project => <WorkRow key={project.id} project={project} />)}
          </ul>
        </main>
      </motion.div>
      <SiteHeader open={sidebarOpen} onToggle={toggleSidebar} searchOpen={searchOpen} onSearchOpen={openSearch} onSearchClose={() => setSearchOpen(false)} />
    </div>
  );
}
