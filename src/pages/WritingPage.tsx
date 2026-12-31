import { Link } from "react-router-dom";
import Sidebar from "@/components/Sidebar";
import SiteHeader from "@/components/SiteHeader";
import { useSidebarState } from "@/lib/siteChrome";
import { pictureAt, usePosts } from "@/lib/posts";
import "./home/home.css";
import "./writing-page.css";

/** Every post on Substack, newest first: a picture each, named when pointed at, like the homepage's projects. */
export default function WritingPage() {
  const [sidebarOpen, setSidebarOpen] = useSidebarState();
  const toggleSidebar = () => setSidebarOpen(open => !open);
  const posts = usePosts(true);
  return (
    <div className="home">
      <Sidebar open={sidebarOpen} onToggle={toggleSidebar} onClose={() => setSidebarOpen(false)} activeSection="writing" showToggle={false} />
      <div className="home-page">
        <main className="writing-page" aria-label="Writing" aria-busy={posts === undefined}>
          <h1 className="sr-only">Writing</h1>
          {posts?.length ? <div className="home-cards">{posts.map((post, index) => (
            <article key={post.slug} className="home-card" data-plain={!post.image || undefined}>
              <Link to={`/writing/${post.slug}`} state={{ fromWriting: true }}>
                <span className="home-card-picture loading-frame">{post.image && <img {...pictureAt(post.image)} alt="" loading={index < 2 ? "eager" : "lazy"} decoding="async" draggable={false} />}</span>
                <span className="home-card-caption"><span>{post.title}</span><span>{new Date(post.date).getUTCFullYear()}</span></span>
              </Link>
            </article>
          ))}</div> : posts !== undefined && <p className="writing-empty starts-page">{posts ? "Coming soon" : "Posts didn’t load. Try again in a minute."}</p>}
        </main>
      </div>
      <SiteHeader open={sidebarOpen} onToggle={toggleSidebar} />
    </div>
  );
}
