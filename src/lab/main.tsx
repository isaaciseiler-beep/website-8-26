import { createRoot } from "react-dom/client";
import { MemoryRouter } from "react-router-dom";
import AskBox from "@/components/AskBox";
import { LIVE } from "@/components/live/liveAnswers";
import "../index.css";
import "../components/picture-loading.css";
import "../pages/home/home.css";
import "./lab.css";

/** The real chat with written answers only, on a page of its own. The site never loads this. */
const realFetch = window.fetch.bind(window);
window.fetch = async (input, init) => {
  const path = String(input instanceof Request ? input.url : input);
  if (path.includes("/api/chat")) return Response.json({ message: "This prototype only answers its own questions." });
  if (path.includes("/api/")) return Response.json({ ready: false });
  return realFetch(input, init);
};
// The microphone is blocked where this is shared, so the box does without it.
if (navigator.mediaDevices) Object.defineProperty(navigator, "mediaDevices", { value: undefined });
if (location.hash === "#light") { document.documentElement.classList.replace("dark", "light"); document.documentElement.style.colorScheme = "light"; }

const cards = ["/project-images/chatlab.jpg", "/project-images/caphill.jpg", "/project-images/aiindex.jpg"];

createRoot(document.getElementById("root")!).render(
  <MemoryRouter>
    <div className="home">
      <main className="home-page">
        <h1 className="sr-only">Chat answers to touch</h1>
        <div className="home-pane"><div className="home-pane-inner">
          <AskBox suggestions={[{ ready: LIVE.slice(0, 3) }]} more={{ ready: LIVE, only: true }} />
        </div></div>
        <div className="home-body"><section className="home-work"><div className="home-column"><div className="home-cards">
          {cards.map(image => <article key={image} className="home-card"><span className="home-card-picture loading-frame"><img src={image} alt="" draggable={false} /></span></article>)}
        </div></div></section></div>
      </main>
    </div>
  </MemoryRouter>,
);
