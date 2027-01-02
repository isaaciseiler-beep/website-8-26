import { useEffect } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import BackArrow from "@/components/BackArrow";
import Sidebar from "@/components/Sidebar";
import SiteHeader from "@/components/SiteHeader";
import { useSidebarState } from "@/lib/siteChrome";
import { pictureAt, usePost } from "@/lib/posts";
import PostBody from "./writing/PostBody";
import "./home/home.css";
import "./project/project.css";
import "./writing-page.css";

/** One post: its picture, then its words, in the style of a project page. */
export default function PostPage() {
  const { slug = "" } = useParams<{ slug: string }>();
  const post = usePost(slug);
  const location = useLocation();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useSidebarState();
  const toggleSidebar = () => setSidebarOpen(open => !open);
  const back = () => location.state?.fromWriting ? navigate(-1) : navigate("/writing");

  // Substack has the original, so search engines are sent there rather than shown two.
  useEffect(() => {
    if (!post) return;
    document.title = `${post.title} | Isaac Seiler`;
    document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]')?.setAttribute("href", post.url);
  }, [post]);

  return (
    <div className="home project">
      <Sidebar open={sidebarOpen} onToggle={toggleSidebar} onClose={() => setSidebarOpen(false)} activeSection="writing" showToggle={false} />
      <div className="home-page">
        <div className="project-side post-side"><BackArrow onClick={back} label="Back to writing" className="post-back" /></div>
        <main className="project-page post-page" aria-busy={post === undefined}>
          {post === null && <p className="starts-page">This post didn’t load. It may have moved.</p>}
          {post && <>
            {post.image && <div className="post-lead loading-frame"><img {...pictureAt(post.image)} alt="" decoding="async" /></div>}
            <h1>{post.title}</h1>
            <PostBody html={post.html} lead={post.image} />
            {post.more && <p className="post-more"><a href={post.url} target="_blank" rel="noopener noreferrer">Keep reading on Substack</a></p>}
          </>}
        </main>
      </div>
      <SiteHeader open={sidebarOpen} onToggle={toggleSidebar} />
    </div>
  );
}
