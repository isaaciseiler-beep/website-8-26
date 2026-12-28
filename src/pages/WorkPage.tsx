import { useSidebarState } from "@/lib/siteChrome";
import { useMotionPreference, useNavigationMotion } from "@/hooks/useMotionPreference";
import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { motion, useSpring, type MotionStyle } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import Sidebar from '@/components/Sidebar';
import SiteHeader from '@/components/SiteHeader';
import { useIsMobile } from '@/hooks/use-mobile';
import WorkRoll from './work/WorkRoll';
import { workRows, type WorkRowData } from './work/workRows';
import './work-page.css';

// Critically damped: it eases in and out without overshoot, and a row that
// changes direction midway keeps its speed instead of restarting.
const ROW_SPRING = { stiffness: 144, damping: 24, restDelta: 0.001, restSpeed: 0.001 };

function WorkRow({ project }: { project: WorkRowData }) {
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
        to={project.href}
      >
        <h2 className="work-item-title">{project.title}</h2>
        <motion.div className="work-item-stage" style={{ '--open': open } as MotionStyle}>
          <p className="work-item-year">{project.year}</p>
          <div className="work-photo">
            <div className="work-photo-window">
              <div className="work-photo-picture">
                <img src={project.photo} data-project={project.id} alt="" decoding="async" draggable={false} />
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
  // Prototype, for review at /work?view=roll. People who turn motion off get the list.
  const [params] = useSearchParams();
  const reduced = useMotionPreference();
  const roll = params.get('view') === 'roll' && !reduced;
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
        <main className={roll ? undefined : 'work-page photos-shell'} aria-label="Work">
          <h1 className="sr-only">Work</h1>
          {roll ? <WorkRoll paused={searchOpen || sidebarOpen} /> : (
            <ul className="work-list">
              {workRows.map(project => <WorkRow key={project.id} project={project} />)}
            </ul>
          )}
        </main>
      </motion.div>
      <SiteHeader open={sidebarOpen} onToggle={toggleSidebar} searchOpen={searchOpen} onSearchOpen={openSearch} onSearchClose={() => setSearchOpen(false)} />
    </div>
  );
}
