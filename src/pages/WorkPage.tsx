import { useSidebarState } from "@/lib/siteChrome";
import { useNavigationMotion } from "@/hooks/useMotionPreference";
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import Sidebar from '@/components/Sidebar';
import SiteHeader from '@/components/SiteHeader';
import { useIsMobile } from '@/hooks/use-mobile';
import WorkCounted from './work/WorkCounted';
import WorkMobile from './work/WorkMobile';
import WorkPeriods from './work/WorkPeriods';
import './work/work-looks.css';

const LOOKS = ['counted', 'mobile', 'periods'] as const;
type Look = typeof LOOKS[number];

export default function WorkPage() {
  const [sidebarOpen, setSidebarOpen] = useSidebarState();
  const [params] = useSearchParams();
  const look: Look = LOOKS.find(name => name === params.get('look')) ?? 'counted';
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
        <main className="work-look" aria-label="Work">
          <h1 className="sr-only">Work</h1>
          {look === 'counted' && <WorkCounted />}
          {look === 'mobile' && <WorkMobile />}
          {look === 'periods' && <WorkPeriods />}
        </main>
      </motion.div>
      {/* Review only: remove with the unchosen looks before this ships. */}
      <nav className="look-switch" aria-label="Compare directions">
        {LOOKS.map(name => <Link key={name} to={`/work?look=${name}`} replace aria-current={name === look ? 'page' : undefined}>{name}</Link>)}
      </nav>
      <SiteHeader open={sidebarOpen} onToggle={toggleSidebar} searchOpen={searchOpen} onSearchOpen={openSearch} onSearchClose={() => setSearchOpen(false)} />
    </div>
  );
}
