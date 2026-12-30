import { useSidebarState } from "@/lib/siteChrome";
import { useMotionPreference as useReducedMotion } from "@/hooks/useMotionPreference";
import { useState } from 'react';
import Sidebar from '@/components/Sidebar';
import SiteHeader from '@/components/SiteHeader';
import { MOTION_DURATION, MOTION_EASE } from '@/lib/motion';
import './writing-page.css';

export default function WritingPage() {
  const [sidebarOpen, setSidebarOpen] = useSidebarState();
  const reduced = useReducedMotion();
  const toggleSidebar = () => setSidebarOpen(open => !open);
  return <div className="min-h-screen bg-background text-foreground">
    <Sidebar open={sidebarOpen} onToggle={toggleSidebar} onClose={() => setSidebarOpen(false)} activeSection="writing" showToggle={false} />
    <main className="writing-shell beside-menu">
      <p className="writing-coming-soon starts-page">Coming soon</p>
    </main>
    <SiteHeader open={sidebarOpen} onToggle={toggleSidebar} />
  </div>;
}
