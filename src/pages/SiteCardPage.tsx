import { useCallback, useEffect, useRef, useState } from "react";
import Sidebar from "@/components/Sidebar";
import SiteHeader from "@/components/SiteHeader";
import { useMotionPreference } from "@/hooks/useMotionPreference";
import { useSidebarState } from "@/lib/siteChrome";
import Intro, { opensWithIntro } from "./site-card/Intro";
import SiteCards from "./site-card/SiteCards";
import { startSiteCard } from "./site-card/motion";
import { SITE_CARD_ENTRY, SITE_ESSAY } from "@/lib/siteCard.mjs";
import "./site-card-page.css";

function Cards({ still }: { still: boolean }) {
  const root = useRef<HTMLElement>(null);
  const [intro, setIntro] = useState(() => opensWithIntro(still));
  const [ready, setReady] = useState(!intro);
  const onReady = useCallback(() => setReady(true), []);
  const onDone = useCallback(() => setIntro(false), []);
  useEffect(() => ready ? startSiteCard(root.current!, still) : undefined, [ready, still]);
  return <main ref={root} className={`site-card beside-menu${still ? " is-still" : ""}`}>
    {intro && <Intro onReady={onReady} onDone={onDone} />}
    {SITE_ESSAY.length ? <header className="essay">
      <div className="essay-title"><h1>{SITE_CARD_ENTRY.title}</h1></div>
      <div>{SITE_ESSAY.map(text => <p key={text}>{text}</p>)}</div>
    </header> : <h1 className="sr-only">Site card</h1>}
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
