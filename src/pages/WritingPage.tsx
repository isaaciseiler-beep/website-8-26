import { useSidebarState } from "@/lib/siteChrome";
import { useNavigationMotion } from "@/hooks/useMotionPreference";
import { useMotionPreference as useReducedMotion } from "@/hooks/useMotionPreference";
import { useState } from 'react';
import { motion } from 'framer-motion';
import Sidebar from '@/components/Sidebar';
import SiteHeader from '@/components/SiteHeader';
import { useIsMobile } from '@/hooks/use-mobile';
import { MOTION_DURATION, MOTION_EASE } from '@/lib/motion';
import './writing-page.css';

export default function WritingPage() {
  const [sidebarOpen, setSidebarOpen] = useSidebarState();
  const navigationMotion = useNavigationMotion(sidebarOpen);
  const mobile = useIsMobile();
  const reduced = useReducedMotion();
  const offset = !mobile && sidebarOpen;
  const toggleSidebar = () => setSidebarOpen(open => !open);
  return <div className="min-h-screen bg-background text-foreground">
    <Sidebar open={sidebarOpen} onToggle={toggleSidebar} onClose={() => setSidebarOpen(false)} activeSection="writing" showToggle={false} />
    <motion.main className="writing-shell" animate={{ marginLeft: sidebarOpen && !mobile ? 200 : 0, width: offset ? 'calc(100% - 200px)' : '100%' }} transition={navigationMotion}>
      <p className="writing-coming-soon">Coming soon</p>
    </motion.main>
    <SiteHeader open={sidebarOpen} onToggle={toggleSidebar} />
  </div>;
}
