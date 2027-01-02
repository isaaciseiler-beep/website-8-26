import { Link, useLocation } from 'react-router-dom';
import AskBox from '@/components/AskBox';
import { Rows } from '@/components/AboutText';
import Sidebar from '@/components/Sidebar';
import SiteHeader from '@/components/SiteHeader';
import { useIsMobile } from '@/hooks/use-mobile';
import { usePhoneLayout } from '@/hooks/usePhoneLayout';
import { OPENING, READY } from '@/lib/aboutTalk';
import { useSidebarState } from '@/lib/siteChrome';
import { ABOUT_SETS } from '@/lib/suggestions';
import { ABOUT_PHOTO, PROFILE_BIO } from '@/lib/siteIdentity.mjs';
import { education, honors, roles, type Line } from './home/homeContent';
import './home/home.css';
import './about-page.css';

const Lines = ({ title, lines }: { title: string; lines: Line[] }) => <section><h2>{title}</h2><Rows lines={lines} unseen /></section>;

/** One photo, and the conversation says the rest. Beside it, it opens by itself. On a phone the photo has the page, and it opens from the box. */
export default function AboutPage() {
  const [sidebarOpen, setSidebarOpen] = useSidebarState();
  const offset = !useIsMobile() && sidebarOpen;
  const open = useLocation().hash.slice(1);
  const phone = usePhoneLayout();
  const toggleSidebar = () => setSidebarOpen(open => !open);

  return (
    <div className="home">
      <Sidebar open={sidebarOpen} onToggle={toggleSidebar} onClose={() => setSidebarOpen(false)} activeSection="about" showToggle={false} />
      <div className="home-page">
        <div className="home-pane" {...(offset ? { inert: "" } : {})}><div className="home-pane-inner">
          {phone ? <AskBox key="phone" suggestions={ABOUT_SETS} more={{ ready: READY, open }} /> : <AskBox key="beside" talk={{ opening: OPENING, ready: READY, open }} />}
        </div></div>
        <main className="about-beside">
          <h1 className="sr-only">About Isaac Seiler</h1>
          <div className="about-frame">
            <Link to="/" aria-label={`${ABOUT_PHOTO.alt}. Go to the homepage`} draggable={false}>
              <picture className="loading-frame">
                <source type="image/avif" srcSet={[960, 1600].map(width => `${ABOUT_PHOTO.src.replace('.jpg', `-${width}.avif`)} ${width}w`).join(', ')} sizes="(max-width: 759px) 60vw, min(43vw, 52vh)" />
                {/* The address in `src` is the one search engines keep. */}
                <img src={ABOUT_PHOTO.src} alt={ABOUT_PHOTO.alt} width={2000} height={2000} {...{ fetchpriority: 'high' }} decoding="async" draggable={false} />
              </picture>
            </Link>
          </div>
          {/* What the conversation can say, for search engines and screen readers. */}
          <div className="sr-only">
            {phone && PROFILE_BIO.map(line => <p key={line}>{line}</p>)}
            <Lines title="Experience" lines={roles} />
            <Lines title="Education" lines={education} />
            <Lines title="Honors" lines={honors} />
          </div>
        </main>
      </div>
      <SiteHeader open={sidebarOpen} onToggle={toggleSidebar} />
    </div>
  );
}
