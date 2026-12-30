import { Link } from 'react-router-dom';
import AskBox from '@/components/AskBox';
import Sidebar from '@/components/Sidebar';
import SiteHeader from '@/components/SiteHeader';
import { useIsMobile } from '@/hooks/use-mobile';
import { useSidebarState } from '@/lib/siteChrome';
import { PROFILE_BIO } from '@/lib/siteIdentity.mjs';
import { profilePhotoAt, profilePhotoUrl } from '@/lib/tileImages';
import { education, honors, roles, type Line } from './home/homeContent';
import './home/home.css';
import './about-page.css';

/** The résumé as plain text, with formal names. */
function Lines({ title, lines }: { title: string; lines: Line[] }) {
  return (
    <section>
      <h2>{title}</h2>
      <ul>
        {lines.map(({ name, full, detail, years, href }) => (
          <li key={name}>
            <span>{href ? <Link to={href}>{full ?? name}</Link> : full ?? name}</span>
            {detail && <span className="about-detail">{detail}</span>}
            {years && <span className="about-years">{years}</span>}
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function AboutPage() {
  const [sidebarOpen, setSidebarOpen] = useSidebarState();
  const offset = !useIsMobile() && sidebarOpen;
  const toggleSidebar = () => setSidebarOpen(open => !open);

  return (
    <div className="home">
      <Sidebar open={sidebarOpen} onToggle={toggleSidebar} onClose={() => setSidebarOpen(false)} activeSection="about" showToggle={false} />
      <div className="home-page">
        <div className="home-pane" {...(offset ? { inert: "" } : {})}><div className="home-pane-inner">
          <AskBox prompt="Ask about Isaac" question="Who is Isaac?" />
        </div></div>
        <main className="about-page">
          <div className="about-bio">
            <h1 className="sr-only">About Isaac Seiler</h1>
            <span className="about-photo loading-frame"><img src={profilePhotoAt(1080)} srcSet={`${profilePhotoAt(640)} 640w, ${profilePhotoAt(1080)} 1080w`} sizes="(max-width: 767px) 92vw, 36vw"
              onError={event => { const image = event.currentTarget; if (image.srcset) { image.srcset = ""; image.src = profilePhotoUrl; } }} alt="Isaac Seiler on a street at night, smiling" width={3888} height={3888} decoding="async" draggable={false} /></span>
            <div>
              {PROFILE_BIO.map(paragraph => <p key={paragraph}>{paragraph.split(/(Summation|co-founder)/).map(part =>
                part === "Summation" ? <a key={part} href="https://www.summation.com/" target="_blank" rel="noopener noreferrer">{part}</a>
                  : part === "co-founder" ? <span key={part} className="about-whole">{part}</span> : part)}</p>)}
            </div>
          </div>
          <Lines title="Experience" lines={roles} />
          <Lines title="Education" lines={education} />
          <Lines title="Honors" lines={honors} />
        </main>
      </div>
      <SiteHeader open={sidebarOpen} onToggle={toggleSidebar} />
    </div>
  );
}
