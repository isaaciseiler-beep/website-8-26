import { useEffect } from "react";
import Crate from "@/components/Crate";
import Sidebar from "@/components/Sidebar";
import SiteHeader from "@/components/SiteHeader";
import { useSidebarState } from "@/lib/siteChrome";
import "./music-page.css";

export default function MusicPage() {
  const [sidebarOpen, setSidebarOpen] = useSidebarState();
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
    <div className="music-page bg-background text-foreground">
      <Sidebar open={sidebarOpen} onToggle={toggleSidebar} onClose={() => setSidebarOpen(false)} showToggle={false} />
      <div className="site-room music-shell">
        <main className="music-main" aria-label="Music">
          <h1 className="sr-only">What I'm listening to</h1>
          <Crate disabled={sidebarOpen} />
        </main>
      </div>
      <SiteHeader open={sidebarOpen} onToggle={toggleSidebar} />
    </div>
  );
}
