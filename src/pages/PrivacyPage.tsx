import Sidebar from "@/components/Sidebar";
import SiteHeader from "@/components/SiteHeader";
import { CONTACT_MAILTO } from "@/lib/site";
import { useSidebarState } from "@/lib/siteChrome";
import { allowCookies, browserSaysNo, refuseCookies, useVisits } from "@/lib/visits";
import "./privacy-page.css";

export default function PrivacyPage() {
  const [sidebarOpen, setSidebarOpen] = useSidebarState();
  const { said, on } = useVisits();
  const toggleSidebar = () => setSidebarOpen(open => !open);
  const never = browserSaysNo();
  const off = never || said === "no";
  const allowed = !off && (on || said !== null);
  return <div className="min-h-screen bg-background text-foreground">
    <Sidebar open={sidebarOpen} onToggle={toggleSidebar} onClose={() => setSidebarOpen(false)} showToggle={false} />
    <main className="privacy-page beside-menu">
      <h1 className="starts-page">Privacy</h1>
      <p>I like knowing which parts of this site people enjoy, and whether they come back. Here’s what that takes.</p>
      <h2>The chat</h2>
      <p>When the chat runs in the cloud, your messages are encrypted in transit, and the AI reads them to answer. That’s Thinking Machines, with Mistral as backup. TypeSafe sometimes looks first, to see if I’ve already written the answer. I don’t save or log what you type, and the conversation is gone when you close the tab. Those companies may keep messages for a while under their own rules, so leave out anything secret.</p>
      <p>When it runs on your computer, new messages never leave it. The one-time download comes from Hugging Face.</p>
      <p>If you use the mic, Mistral turns the recording into text, and I don’t keep it. If you send me a note, it reaches my email through Resend.</p>
      <h2>The cookie</h2>
      <p>It holds one random number, so I can tell that two visits came from the same browser. With it I keep the pages you open, the suggested questions you tap, the site that sent you here, your country, and whether you’re on a phone or a computer.</p>
      <p>I don’t store your name or IP address with it, or anything you type. Once the chat’s AI has moved to your computer, nothing from the chat is counted.</p>
      <p>The cookie lasts 180 days, and I clear out visits older than that. They sit in a private database at Neon, in Germany. I don’t sell them or use them for ads.</p>
      <h2>Other companies</h2>
      <p>Vercel runs the site. Some things come straight from others: larger photos from Cloudflare, album covers and previews from TIDAL (a few covers from Spotify), the globe from Mapbox, pictures in my posts from Substack, and videos from YouTube. Each sees your IP address when it sends you something. A post from X loads only if you press its button.</p>
      <h2>Your choice</h2>
      <p role="status">{never ? "Your browser asks sites not to track you, so cookies are off." : off ? "Cookies are off." : allowed ? "Cookies are on. Turning them off also deletes the visits stored with yours." : "You haven’t chosen yet."}</p>
      {!never && <div className="privacy-choice">
        {!allowed && <button type="button" onClick={allowCookies}>Turn cookies on</button>}
        {!off && <button type="button" onClick={refuseCookies}>Turn cookies off</button>}
      </div>}
      <h2>Without cookies</h2>
      <p>The site still counts each page view: the page, the site that sent you, your country, and whether it’s a phone or a computer. Nothing ties one view to another, or to you.</p>
      <p>Questions? <a href={CONTACT_MAILTO}>Email me.</a></p>
    </main>
    <SiteHeader open={sidebarOpen} onToggle={toggleSidebar} />
  </div>;
}
