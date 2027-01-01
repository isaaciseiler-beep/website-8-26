import { Link } from "react-router-dom";
import Sidebar from "@/components/Sidebar";
import SiteHeader from "@/components/SiteHeader";
import { CONTACT_MAILTO } from "@/lib/site";
import { useSidebarState } from "@/lib/siteChrome";
import "./privacy-page.css";

/** The owner approved this draft. One phrase changed since: the chat “answers from” his work, because no model is trained on it. Ask before changing more. */
export default function TermsPage() {
  const [sidebarOpen, setSidebarOpen] = useSidebarState();
  const toggleSidebar = () => setSidebarOpen(open => !open);
  return <div className="min-h-screen bg-background text-foreground">
    <Sidebar open={sidebarOpen} onToggle={toggleSidebar} onClose={() => setSidebarOpen(false)} showToggle={false} />
    <main className="privacy-page beside-menu">
      <h1 className="starts-page">Terms</h1>
      <p>This is my personal site. Look around, ask it things, and share what you like. A few ground rules come with that.</p>
      <h2>The chat</h2>
      <p>The chat is an AI that answers from my work. It can get things wrong, and it doesn’t speak for me. If an answer matters, check it against the pages here or ask me.</p>
      <p>Please leave out anything secret or sensitive, about you or anyone else. The <Link to="/privacy">Privacy page</Link> explains where your messages go.</p>
      <h2>My work</h2>
      <p>Unless I say otherwise, the writing and photos here are mine. Link to them and quote them with credit. Ask me before you republish a photo or a whole piece, or use either to sell something. Logos and other people’s work belong to them.</p>
      <h2>AI agents</h2>
      <p>Agents are welcome to read the site, search it, and ask it questions. If yours passes something along, have it link to the page it came from. Don’t let it present the chat’s answers as quotes from me.</p>
      <h2>Play fair</h2>
      <p>Don’t try to break the site, get into the private parts, flood it with requests, or use it to harm or impersonate anyone. I can block anyone who does.</p>
      <h2>No promises</h2>
      <p>I try to keep everything accurate and running, but the site comes as is. Pages can go out of date, and things can break or disappear. Nothing here is professional advice. As far as the law allows, I’m not responsible for losses that come from relying on it. Sites I link to have their own rules.</p>
      <p>I may update these terms, and the newest version will always be on this page.</p>
      <p>Questions? <a href={CONTACT_MAILTO}>Email me.</a></p>
    </main>
    <SiteHeader open={sidebarOpen} onToggle={toggleSidebar} />
  </div>;
}
