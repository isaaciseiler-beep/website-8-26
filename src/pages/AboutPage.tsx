import { useSidebarState } from "@/lib/siteChrome";
import { useState } from 'react';
import { motion } from 'framer-motion';
import Sidebar from '@/components/Sidebar';
import SiteHeader from '@/components/SiteHeader';
import { useIsMobile } from '@/hooks/use-mobile';
import { useNavigationMotion } from '@/hooks/useMotionPreference';
import { Link } from 'react-router-dom';
import { PROFILE_BIO } from '@/lib/siteIdentity.mjs';
import { education, honors, roles, type Line } from './home/homeContent';

/** The résumé as plain text, with formal names. */
function Lines({ title, lines }: { title: string; lines: Line[] }) {
  return (
    <section className="mt-14">
      <h2 className="mb-4 font-normal text-foreground/55">{title}</h2>
      <ul className="space-y-4">
        {lines.map(({ name, full, detail, years, href }) => (
          <li key={name} className="flex items-baseline justify-between gap-6">
            <span>
              {href ? <Link to={href} className="underline-offset-4 hover:underline">{full ?? name}</Link> : full ?? name}
              {detail && <span className="block text-foreground/55">{detail}</span>}
            </span>
            {years && <span className="shrink-0 tabular-nums text-foreground/55">{years}</span>}
          </li>
        ))}
      </ul>
    </section>
  );
}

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
            {PROFILE_BIO.map(paragraph => <p key={paragraph}>{paragraph}</p>)}
          </div>
          <Lines title="Experience" lines={roles} />
          <Lines title="Education" lines={education} />
          <Lines title="Honors" lines={honors} />
        </article>
      </motion.main>
      <SiteHeader open={sidebarOpen} onToggle={toggleSidebar} />
    </div>
  );
}
