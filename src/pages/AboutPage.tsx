import { useLocation } from 'react-router-dom';
import { Paragraphs, Rows } from '@/components/AboutText';
import Mosaic from '@/components/Mosaic';
import AskBox from '@/components/AskBox';
import Sidebar from '@/components/Sidebar';
import SiteHeader from '@/components/SiteHeader';
import { useIsMobile } from '@/hooks/use-mobile';
import { useSidebarState } from '@/lib/siteChrome';
import { OPENING, READY } from '@/lib/aboutTalk';
import { PROFILE_BIO } from '@/lib/siteIdentity.mjs';
import { profilePhotoAt, profilePhotoUrl } from '@/lib/tileImages';
import { education, honors, roles, type Line } from './home/homeContent';
import './home/home.css';
import './about-page.css';

const Lines = ({ title, lines }: { title: string; lines: Line[] }) => <section id={title.toLowerCase()}><h2>{title}</h2><Rows lines={lines} /></section>;

export default function AboutPage() {
  const [sidebarOpen, setSidebarOpen] = useSidebarState();
  const offset = !useIsMobile() && sidebarOpen;
  const { search, hash } = useLocation();
  /** The same page told as a conversation beside a mosaic, at /about?view=chat until the owner picks one. */
  const chat = new URLSearchParams(search).get('view') === 'chat';
  const toggleSidebar = () => setSidebarOpen(open => !open);

  return (
    <div className="home" data-view={chat ? 'chat' : undefined}>
      <Sidebar open={sidebarOpen} onToggle={toggleSidebar} onClose={() => setSidebarOpen(false)} activeSection="about" showToggle={false} />
      <div className="home-page">
        <div className="home-pane" {...(offset ? { inert: "" } : {})}><div className="home-pane-inner">
          {chat ? <AskBox key="chat" prompt="Ask about Isaac" talk={{ opening: OPENING, ready: READY, open: hash.slice(1) }} /> : <AskBox prompt="Ask about Isaac" question="Who is Isaac?" />}
        </div></div>
        {chat ? <main className="about-mosaic">
          <h1 className="sr-only">About Isaac Seiler</h1>
          <Mosaic alt="Isaac Seiler on a street at night, smiling, under a string of red lanterns" />
          {/* Every answer the conversation can open, for search engines and screen readers. */}
          <div className="sr-only">
            <Lines title="Experience" lines={roles} />
            <Lines title="Education" lines={education} />
            <Lines title="Honors" lines={honors} />
          </div>
        </main> : <main className="about-page">
          <div className="about-bio">
            <h1 className="sr-only">About Isaac Seiler</h1>
            <span className="about-photo loading-frame"><img src={profilePhotoAt(1080)} srcSet={`${profilePhotoAt(640)} 640w, ${profilePhotoAt(1080)} 1080w`} sizes="(max-width: 767px) 92vw, 36vw"
              onError={event => { const image = event.currentTarget; if (image.srcset) { image.srcset = ""; image.src = profilePhotoUrl; } }} alt="Isaac Seiler on a street at night, smiling" width={3888} height={3888} decoding="async" draggable={false} /></span>
            <div>
              <Paragraphs lines={PROFILE_BIO} />
            </div>
          </div>
          <Lines title="Experience" lines={roles} />
          <Lines title="Education" lines={education} />
          <Lines title="Honors" lines={honors} />
        </main>}
      </div>
      <SiteHeader open={sidebarOpen} onToggle={toggleSidebar} />
    </div>
  );
}
