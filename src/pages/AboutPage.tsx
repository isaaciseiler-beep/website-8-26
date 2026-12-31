import { useLocation } from 'react-router-dom';
import AskBox from '@/components/AskBox';
import { Rows } from '@/components/AboutText';
import Sidebar from '@/components/Sidebar';
import SiteHeader from '@/components/SiteHeader';
import { useIsMobile } from '@/hooks/use-mobile';
import { usePhoneLayout } from '@/hooks/usePhoneLayout';
import { ABOUT_PHOTOS } from '@/lib/aboutPhotos';
import { OPENING, READY } from '@/lib/aboutTalk';
import { showStoredPhoto, sizedPhoto } from '@/lib/photoSize';
import { useSidebarState } from '@/lib/siteChrome';
import { ABOUT_SETS } from '@/lib/suggestions';
import { PROFILE_BIO } from '@/lib/siteIdentity.mjs';
import { education, honors, roles, type Line } from './home/homeContent';
import './home/home.css';
import './about-page.css';

const Lines = ({ title, lines }: { title: string; lines: Line[] }) => <section><h2>{title}</h2><Rows lines={lines} /></section>;

/** Four photos, and the conversation says the rest. Beside them it opens by itself. On a phone the photos have the page, and it opens from the box. */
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
          <div className="about-grid">
            {ABOUT_PHOTOS.map(({ src, alt, focus }, place) => src
              ? <span key={place} className="loading-frame"><img src={sizedPhoto(src, 'card')} alt={alt} style={{ objectPosition: focus }} onError={event => showStoredPhoto(event.currentTarget, src)} decoding="async" draggable={false} /></span>
              : <span key={place} />)}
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
