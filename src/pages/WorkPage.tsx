import { useSidebarState } from "@/lib/siteChrome";
import { useMotionPreference, useNavigationMotion } from "@/hooks/useMotionPreference";
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useSpring, type MotionStyle } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import Sidebar from '@/components/Sidebar';
import SiteHeader from '@/components/SiteHeader';
import { useIsMobile } from '@/hooks/use-mobile';
import { hiddenProjectIds, orderProjectItemsForWork, projectItems, type ProjectItem } from '@/lib/siteContent';
import './work-page.css';

// Newest first. Projects from the same year keep their curated order.
const projects = orderProjectItemsForWork(projectItems)
  .filter(project => !hiddenProjectIds.has(project.id))
  .sort((a, b) => parseInt(b.year) - parseInt(a.year));

// Critically damped: it eases in and out without overshoot, and a row that
// changes direction midway keeps its speed instead of restarting.
const ROW_SPRING = { stiffness: 144, damping: 24, restDelta: 0.001, restSpeed: 0.001 };

// Small local crops, framed so the resting square lands on the subject.
const rowImages: Record<string, string> = {
  'artificial-intelligence-in-state-government-index': '/work-list/aiindex.webp',
  'fulbright-focus-group-sponsored-by-openai': '/work-list/chatlab.webp',
  'senior-thesis-local-journalism': '/work-list/ainews.webp',
  'boehringer-cares-foundation-rebrand-strategy-shift': '/work-list/bicares.webp',
  'openai-product-testing-and-feedback': '/work-list/chatgpt-100-chats.webp',
};

function WorkRow({ project }: { project: ProjectItem }) {
  const reduced = useMotionPreference();
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const target = hovered || focused ? 1 : 0;
  const open = useSpring(0, ROW_SPRING);

  useEffect(() => {
    if (reduced) open.jump(target);
    else open.set(target);
  }, [open, reduced, target]);

  return (
    <li>
      <Link
        className="work-item"
        onPointerEnter={event => setHovered(event.pointerType !== 'touch')}
        onPointerLeave={() => setHovered(false)}
        onFocus={event => setFocused(window.matchMedia('(hover:hover)').matches && event.currentTarget.matches(':focus-visible'))}
        onBlur={() => setFocused(false)}
        state={{ fromWork: true }}
        to={`/projects/${project.id}`}
      >
        <h2 className="work-item-title">{project.title}</h2>
        <motion.div className="work-item-stage" style={{ '--open': open } as MotionStyle}>
          <p className="work-item-year">{parseInt(project.year)}</p>
          <div className="work-photo">
            <div className="work-photo-window">
              <div className="work-photo-picture">
                <img src={rowImages[project.id] ?? project.image} data-project={project.id} alt="" decoding="async" draggable={false} />
              </div>
            </div>
          </div>
          <ArrowRight className="work-item-arrow" strokeWidth={1.5} aria-hidden="true" />
        </motion.div>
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
