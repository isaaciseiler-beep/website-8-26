import { useEffect, useRef } from "react";
import Sidebar from "@/components/Sidebar";
import SiteHeader from "@/components/SiteHeader";
import { useMotionPreference } from "@/hooks/useMotionPreference";
import { useSidebarState } from "@/lib/siteChrome";
import SiteCards from "./site-card/SiteCards";
import { startSiteCard } from "./site-card/motion";
import "./site-card-page.css";

function Cards({ still }: { still: boolean }) {
  const root = useRef<HTMLElement>(null);
  useEffect(() => startSiteCard(root.current!, still), [still]);
  return <main ref={root} className={`site-card beside-menu${still ? " is-still" : ""}`}>
    <h1 className="sr-only">Site card</h1>
    <SiteCards />
  </main>;
}

export default function SiteCardPage() {
  const [sidebarOpen, setSidebarOpen] = useSidebarState();
  const toggleSidebar = () => setSidebarOpen(open => !open);
  const still = useMotionPreference();
  return <div className="min-h-screen bg-background text-foreground">
    <Sidebar open={sidebarOpen} onToggle={toggleSidebar} onClose={() => setSidebarOpen(false)} showToggle={false} />
    {/* The drawings add to the page themselves, so a change of motion starts it afresh. */}
    <Cards key={String(still)} still={still} />
    <SiteHeader open={sidebarOpen} onToggle={toggleSidebar} />
  </div>;
}
