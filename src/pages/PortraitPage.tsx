import { Link } from "react-router-dom";
import Sidebar from "@/components/Sidebar";
import SiteHeader from "@/components/SiteHeader";
import { useSidebarState } from "@/lib/siteChrome";
import { PORTRAIT } from "@/lib/siteIdentity.mjs";
import "./portrait-page.css";

const copy = (width: number) => `${PORTRAIT.src.replace(/\.jpg$/, "")}-${width}.avif ${width}w`;

/** One photo of the owner, whole. Search engines need a page that shows it, and the owner wants it kept off About.
 * `src` stays the file itself, the one address image search is given; browsers take a lighter copy.
 * The name and the photo lead to the homepage, for people who arrive from image search. */
export default function PortraitPage() {
  const [sidebarOpen, setSidebarOpen] = useSidebarState();
  const toggleSidebar = () => setSidebarOpen(open => !open);
  return <div className="min-h-screen bg-background text-foreground">
    <Sidebar open={sidebarOpen} onToggle={toggleSidebar} onClose={() => setSidebarOpen(false)} showToggle={false} />
    <main className="portrait-page beside-menu">
      <h1 className="starts-page"><Link to="/">Isaac Seiler</Link></h1>
      <Link to="/" aria-label={`${PORTRAIT.alt}. Go to the homepage`}><img src={PORTRAIT.src} srcSet={`${copy(960)}, ${copy(1600)}`} sizes="(min-width: 768px) 60vh, 100vw" width={2000} height={3001} alt={PORTRAIT.alt} fetchPriority="high" /></Link>
      <p>Photo by {PORTRAIT.credit}</p>
    </main>
    <SiteHeader open={sidebarOpen} onToggle={toggleSidebar} />
  </div>;
}
