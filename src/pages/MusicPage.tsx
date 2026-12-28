import { useEffect } from "react";
import { motion } from "framer-motion";
import Radio from "@/components/Radio";
import Sidebar from "@/components/Sidebar";
import SiteHeader from "@/components/SiteHeader";
import { useIsMobile } from "@/hooks/use-mobile";
import { useNavigationMotion } from "@/hooks/useMotionPreference";
import { useSidebarState } from "@/lib/siteChrome";
import "./music-page.css";

export default function MusicPage() {
  const [sidebarOpen, setSidebarOpen] = useSidebarState();
  const navigationMotion = useNavigationMotion(sidebarOpen);
  const offset = !useIsMobile() && sidebarOpen;
  const toggleSidebar = () => setSidebarOpen(open => !open);

  useEffect(() => {
    const bodyOverflow = document.body.style.overflow;
    const rootOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = bodyOverflow;
      document.documentElement.style.overflow = rootOverflow;
    };
  }, []);

  return (
    <div className="radio-page bg-background text-foreground">
      <Sidebar open={sidebarOpen} onToggle={toggleSidebar} onClose={() => setSidebarOpen(false)} showToggle={false} />
      <motion.div className="radio-shell" animate={{ marginLeft: offset ? 200 : 0, width: offset ? "calc(100% - 200px)" : "100%" }} transition={navigationMotion}>
        <main className="radio-main" aria-label="Music">
          <h1 className="sr-only">What I'm listening to</h1>
          <Radio disabled={sidebarOpen} />
        </main>
      </motion.div>
      <SiteHeader open={sidebarOpen} onToggle={toggleSidebar} />
    </div>
  );
}
