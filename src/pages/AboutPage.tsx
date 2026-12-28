import { useSidebarState } from "@/lib/siteChrome";
import { useState } from 'react';
import { motion } from 'framer-motion';
import Sidebar from '@/components/Sidebar';
import SiteHeader from '@/components/SiteHeader';
import { useIsMobile } from '@/hooks/use-mobile';
import { useNavigationMotion } from '@/hooks/useMotionPreference';
import { PROFILE_SUMMARY } from '@/lib/siteIdentity.mjs';

export default function AboutPage() {
  const [sidebarOpen, setSidebarOpen] = useSidebarState();
  const mobile = useIsMobile();
  const navigationMotion = useNavigationMotion(sidebarOpen);
  const offset = !mobile && sidebarOpen;
  const toggleSidebar = () => setSidebarOpen(open => !open);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Sidebar open={sidebarOpen} onToggle={toggleSidebar} onClose={() => setSidebarOpen(false)} activeSection="about" showToggle={false} />
      <motion.main
        className="min-h-screen px-6 pb-24 pt-32 md:pt-40"
        animate={{ marginLeft: sidebarOpen && !mobile ? 200 : 0, width: offset ? 'calc(100% - 200px)' : '100%' }}
        transition={navigationMotion}
      >
        <article className="mx-auto max-w-xl">
          <h1 className="mb-8 text-3xl font-medium tracking-tight">About</h1>
          <div className="space-y-6 text-lg leading-relaxed">
            <p>{PROFILE_SUMMARY}</p>
            <p>Previously, Isaac helped build a congressional office and managed communications for a Member of Congress, led AI literacy work with educators in Taiwan with support from OpenAI, and researched how AI and digital platforms affect journalism.</p>
            <p>He is a Fulbright and Truman Scholar and was a member of the first cohort of OpenAI’s ChatGPT Lab.</p>
          </div>
        </article>
      </motion.main>
      <SiteHeader open={sidebarOpen} onToggle={toggleSidebar} />
    </div>
  );
}
