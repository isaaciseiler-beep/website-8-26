import type { CSSProperties } from "react";
import { Link } from "react-router-dom";
import { SITE_CARDS } from "@/lib/siteCard.mjs";
import { TOOLS } from "./tools";

const About = ({ of }: { of: keyof typeof SITE_CARDS }) => (
  <div className="about">
    <h2>{SITE_CARDS[of].title}</h2>
    <p>{SITE_CARDS[of].text}</p>
  </div>
);

/** The nine cards. motion.ts draws inside them once, so this never renders again with anything different. */
export default function SiteCards() {
  return (
    <>
      <section className="row">
        <About of="laptop" />
        <div className="card">
          <figure id="card-move" tabIndex={0} role="button" aria-label="Move the model between the cloud and the laptop">
            <canvas aria-hidden="true"></canvas>
          </figure>
        </div>
      </section>
      <section className="row">
        <About of="facts" />
        <div className="card">
          <figure
            id="card-num"
            role="img"
            aria-label="Someone asks how many educators Isaac taught. The model answers 25. That number is not in Isaac’s notes, so it is crossed out, and the visitor gets the answer from the notes instead: 20."
          >
            <p className="asked">How many educators did Isaac teach?</p>
            <div className="reply">
              <p className="draft">
                <span>Isaac</span> <span>taught</span>{" "}
                <span className="wrong">
                  25<i></i>
                  <small>Not in my notes</small>
                </span>{" "}
                <span>educators</span> <span>in</span> <span>Taiwan.</span>
              </p>
              <p className="sent">
                I’m not sure about that part. Isaac pitched and led a six-session ChatGPT lab for 20 educators in Taiwan, then published a guide to nine use cases with OpenAI’s education team.
              </p>
            </div>
          </figure>
        </div>
      </section>
      <section className="row">
        <About of="privacy" />
        <div className="card law">
          <div id="card-kept">
            <svg viewBox="0 8 270 164" role="img" aria-label="The flag of the European Union">
              <g transform="translate(135 90)" fill="#fc0">
                <polygon
                  points="0.00,-10.00 2.25,-3.09 9.51,-3.09 3.63,1.18 5.88,8.09 0.00,3.82 -5.88,8.09 -3.63,1.18 -9.51,-3.09 -2.25,-3.09"
                  style={{ "--x": "0.00px", "--y": "-60.00px", "--n": "0" } as CSSProperties}
                />
                <polygon
                  points="0.00,-10.00 2.25,-3.09 9.51,-3.09 3.63,1.18 5.88,8.09 0.00,3.82 -5.88,8.09 -3.63,1.18 -9.51,-3.09 -2.25,-3.09"
                  style={{ "--x": "30.00px", "--y": "-51.96px", "--n": "1" } as CSSProperties}
                />
                <polygon
                  points="0.00,-10.00 2.25,-3.09 9.51,-3.09 3.63,1.18 5.88,8.09 0.00,3.82 -5.88,8.09 -3.63,1.18 -9.51,-3.09 -2.25,-3.09"
                  style={{ "--x": "51.96px", "--y": "-30.00px", "--n": "2" } as CSSProperties}
                />
                <polygon
                  points="0.00,-10.00 2.25,-3.09 9.51,-3.09 3.63,1.18 5.88,8.09 0.00,3.82 -5.88,8.09 -3.63,1.18 -9.51,-3.09 -2.25,-3.09"
                  style={{ "--x": "60.00px", "--y": "-0.00px", "--n": "3" } as CSSProperties}
                />
                <polygon
                  points="0.00,-10.00 2.25,-3.09 9.51,-3.09 3.63,1.18 5.88,8.09 0.00,3.82 -5.88,8.09 -3.63,1.18 -9.51,-3.09 -2.25,-3.09"
                  style={{ "--x": "51.96px", "--y": "30.00px", "--n": "4" } as CSSProperties}
                />
                <polygon
                  points="0.00,-10.00 2.25,-3.09 9.51,-3.09 3.63,1.18 5.88,8.09 0.00,3.82 -5.88,8.09 -3.63,1.18 -9.51,-3.09 -2.25,-3.09"
                  style={{ "--x": "30.00px", "--y": "51.96px", "--n": "5" } as CSSProperties}
                />
                <polygon
                  points="0.00,-10.00 2.25,-3.09 9.51,-3.09 3.63,1.18 5.88,8.09 0.00,3.82 -5.88,8.09 -3.63,1.18 -9.51,-3.09 -2.25,-3.09"
                  style={{ "--x": "0.00px", "--y": "60.00px", "--n": "6" } as CSSProperties}
                />
                <polygon
                  points="0.00,-10.00 2.25,-3.09 9.51,-3.09 3.63,1.18 5.88,8.09 0.00,3.82 -5.88,8.09 -3.63,1.18 -9.51,-3.09 -2.25,-3.09"
                  style={{ "--x": "-30.00px", "--y": "51.96px", "--n": "7" } as CSSProperties}
                />
                <polygon
                  points="0.00,-10.00 2.25,-3.09 9.51,-3.09 3.63,1.18 5.88,8.09 0.00,3.82 -5.88,8.09 -3.63,1.18 -9.51,-3.09 -2.25,-3.09"
                  style={{ "--x": "-51.96px", "--y": "30.00px", "--n": "8" } as CSSProperties}
                />
                <polygon
                  points="0.00,-10.00 2.25,-3.09 9.51,-3.09 3.63,1.18 5.88,8.09 0.00,3.82 -5.88,8.09 -3.63,1.18 -9.51,-3.09 -2.25,-3.09"
                  style={{ "--x": "-60.00px", "--y": "0.00px", "--n": "9" } as CSSProperties}
                />
                <polygon
                  points="0.00,-10.00 2.25,-3.09 9.51,-3.09 3.63,1.18 5.88,8.09 0.00,3.82 -5.88,8.09 -3.63,1.18 -9.51,-3.09 -2.25,-3.09"
                  style={{ "--x": "-51.96px", "--y": "-30.00px", "--n": "10" } as CSSProperties}
                />
                <polygon
                  points="0.00,-10.00 2.25,-3.09 9.51,-3.09 3.63,1.18 5.88,8.09 0.00,3.82 -5.88,8.09 -3.63,1.18 -9.51,-3.09 -2.25,-3.09"
                  style={{ "--x": "-30.00px", "--y": "-51.96px", "--n": "11" } as CSSProperties}
                />
              </g>
            </svg>
          </div>
          <dl className="laws">
            <div>
              <dt>Local AI, if you want it</dt>
              <dd>Chats never leave your laptop</dd>
            </div>
            <div>
              <dt>Visits without your name</dt>
              <dd>No IP address either</dd>
            </div>
            <div>
              <dt>Visit data stored in the EU</dt>
              <dd>In Germany, under GDPR</dd>
            </div>
          </dl>
        </div>
      </section>
      <section className="row">
        <About of="routes" />
        <div className="card">
          <figure id="card-chat">
            <canvas aria-hidden="true"></canvas>
            <ul>
              <li>
                Already written<span>Instant</span>
              </li>
              <li>
                Jev<span>0.12 seconds</span>
              </li>
              <li>
                Inkling 2 Mini<span>4.7 seconds</span>
              </li>
            </ul>
          </figure>
        </div>
      </section>
      <section className="row">
        <About of="layers" />
        <div className="card">
          <figure id="card-ink" role="img" aria-label="One row of 24 layers. A light runs along it, goes around the middle 12 three times, and a counter finishes on 48.">
            <canvas aria-hidden="true"></canvas>
            <p aria-hidden="true">0</p>
          </figure>
        </div>
      </section>
      <section className="row">
        <About of="agents" />
        <div className="card card-terminal">
          <div className="shell dark">
            <div className="shell-bar" aria-hidden="true">
              <i></i>
              <i></i>
              <i></i>
              <span>claude</span>
            </div>
            <div className="shell-body">
              <pre>
                <i>{"$ "}</i>
                <b></b>
                <i className="caret"></i>
                {"\n"}
                <i className="a">{"> "}</i>
                <span></span>
                {"\n"}
                <i className="say"></i>
                {"\n"}
                <i className="a">{"> "}</i>
                <span></span>
              </pre>
              <figure id="card-term" tabIndex={0} role="button" aria-label="Show the next one">
                <canvas aria-hidden="true"></canvas>
              </figure>
              <div className="next" aria-hidden="true">
                <i>{"> "}</i>
                <b></b>
              </div>
            </div>
          </div>
          <div className="who">
            <button type="button" aria-label="Claude" title="Claude">
              <svg viewBox="0 0 24 24" fill="currentColor" fillRule="evenodd" aria-hidden="true">
                <path d="M4.709 15.955l4.72-2.647.08-.23-.08-.128H9.2l-.79-.048-2.698-.073-2.339-.097-2.266-.122-.571-.121L0 11.784l.055-.352.48-.321.686.06 1.52.103 2.278.158 1.652.097 2.449.255h.389l.055-.157-.134-.098-.103-.097-2.358-1.596-2.552-1.688-1.336-.972-.724-.491-.364-.462-.158-1.008.656-.722.881.06.225.061.893.686 1.908 1.476 2.491 1.833.365.304.145-.103.019-.073-.164-.274-1.355-2.446-1.446-2.49-.644-1.032-.17-.619a2.97 2.97 0 01-.104-.729L6.283.134 6.696 0l.996.134.42.364.62 1.414 1.002 2.229 1.555 3.03.456.898.243.832.091.255h.158V9.01l.128-1.706.237-2.095.23-2.695.08-.76.376-.91.747-.492.584.28.48.685-.067.444-.286 1.851-.559 2.903-.364 1.942h.212l.243-.242.985-1.306 1.652-2.064.73-.82.85-.904.547-.431h1.033l.76 1.129-.34 1.166-1.064 1.347-.881 1.142-1.264 1.7-.79 1.36.073.11.188-.02 2.856-.606 1.543-.28 1.841-.315.833.388.091.395-.328.807-1.969.486-2.309.462-3.439.813-.042.03.049.061 1.549.146.662.036h1.622l3.02.225.79.522.474.638-.079.485-1.215.62-1.64-.389-3.829-.91-1.312-.329h-.182v.11l1.093 1.068 2.006 1.81 2.509 2.33.127.578-.322.455-.34-.049-2.205-1.657-.851-.747-1.926-1.62h-.128v.17l.444.649 2.345 3.521.122 1.08-.17.353-.608.213-.668-.122-1.374-1.925-1.415-2.167-1.143-1.943-.14.08-.674 7.254-.316.37-.729.28-.607-.461-.322-.747.322-1.476.389-1.924.315-1.53.286-1.9.17-.632-.012-.042-.14.018-1.434 1.967-2.18 2.945-1.726 1.845-.414.164-.717-.37.067-.662.401-.589 2.388-3.036 1.44-1.882.93-1.086-.006-.158h-.055L4.132 18.56l-1.13.146-.487-.456.061-.746.231-.243 1.908-1.312-.006.006z"></path>
              </svg>
            </button>
            <button type="button" aria-label="Codex" title="Codex">
              <svg viewBox="0 0 24 24" fill="currentColor" fillRule="evenodd" aria-hidden="true">
                <path
                  clipRule="evenodd"
                  d="M8.086.457a6.105 6.105 0 013.046-.415c1.333.153 2.521.72 3.564 1.7a.117.117 0 00.107.029c1.408-.346 2.762-.224 4.061.366l.063.03.154.076c1.357.703 2.33 1.77 2.918 3.198.278.679.418 1.388.421 2.126a5.655 5.655 0 01-.18 1.631.167.167 0 00.04.155 5.982 5.982 0 011.578 2.891c.385 1.901-.01 3.615-1.183 5.14l-.182.22a6.063 6.063 0 01-2.934 1.851.162.162 0 00-.108.102c-.255.736-.511 1.364-.987 1.992-1.199 1.582-2.962 2.462-4.948 2.451-1.583-.008-2.986-.587-4.21-1.736a.145.145 0 00-.14-.032c-.518.167-1.04.191-1.604.185a5.924 5.924 0 01-2.595-.622 6.058 6.058 0 01-2.146-1.781c-.203-.269-.404-.522-.551-.821a7.74 7.74 0 01-.495-1.283 6.11 6.11 0 01-.017-3.064.166.166 0 00.008-.074.115.115 0 00-.037-.064 5.958 5.958 0 01-1.38-2.202 5.196 5.196 0 01-.333-1.589 6.915 6.915 0 01.188-2.132c.45-1.484 1.309-2.648 2.577-3.493.282-.188.55-.334.802-.438.286-.12.573-.22.861-.304a.129.129 0 00.087-.087A6.016 6.016 0 015.635 2.31C6.315 1.464 7.132.846 8.086.457zm-.804 7.85a.848.848 0 00-1.473.842l1.694 2.965-1.688 2.848a.849.849 0 001.46.864l1.94-3.272a.849.849 0 00.007-.854l-1.94-3.393zm5.446 6.24a.849.849 0 000 1.695h4.848a.849.849 0 000-1.696h-4.848z"
                ></path>
              </svg>
            </button>
            <button type="button" aria-label="Any other AI" title="Any other AI">
              <svg viewBox="0 0 24 24" fill="currentColor" fillRule="evenodd" aria-hidden="true">
                <path d="M15.688 2.343a2.588 2.588 0 00-3.61 0l-9.626 9.44a.863.863 0 01-1.203 0 .823.823 0 010-1.18l9.626-9.44a4.313 4.313 0 016.016 0 4.116 4.116 0 011.204 3.54 4.3 4.3 0 013.609 1.18l.05.05a4.115 4.115 0 010 5.9l-8.706 8.537a.274.274 0 000 .393l1.788 1.754a.823.823 0 010 1.18.863.863 0 01-1.203 0l-1.788-1.753a1.92 1.92 0 010-2.754l8.706-8.538a2.47 2.47 0 000-3.54l-.05-.049a2.588 2.588 0 00-3.607-.003l-7.172 7.034-.002.002-.098.097a.863.863 0 01-1.204 0 .823.823 0 010-1.18l7.273-7.133a2.47 2.47 0 00-.003-3.537z"></path>
                <path d="M14.485 4.703a.823.823 0 000-1.18.863.863 0 00-1.204 0l-7.119 6.982a4.115 4.115 0 000 5.9 4.314 4.314 0 006.016 0l7.12-6.982a.823.823 0 000-1.18.863.863 0 00-1.204 0l-7.119 6.982a2.588 2.588 0 01-3.61 0 2.47 2.47 0 010-3.54l7.12-6.982z"></path>
              </svg>
            </button>
          </div>
        </div>
      </section>
      <section className="row">
        <About of="search" />
        <div className="card bare">
          <figure id="card-twin" role="img" aria-label="A page on this site turning into the plain text that AI reads, and back.">
            <pre className="read">
              <b>{"# Mapping the Rise of AI Across State Government"}</b>
              {`

Year: 2025
Author: Isaac Seiler

I built this benchmark to see which state and territory governments are preparing their own operations for generative AI.

`}
              <b>{"## Rankings"}</b>
              {`

| Rank | Government | Score |
| --- | --- | --- |
| 1 | Maryland | 100.0 |
| 2 | California | 87.1 |
| 3 | Arizona | 85.3 |
| 4 | Georgia | 84.8 |
| 5 | Pennsylvania | 83.5 |
| 6 | Alabama | 75.6 |
| 7 | Utah | 71.8 |
| 8 | New Jersey | 71.7 |
| 9 | Massachusetts | 71.5 |
| 10 | District of Columbia | 70.9 |
| 11 | North Carolina | 70.3 |
| 12 | Colorado | 68.6 |
| 13 | Oregon | 65.8 |
| 14 | Wisconsin | 65.6 |
| 15 | Washington | 60.8 |
| 16 | Virginia | 60.8 |
| 17 | Connecticut | 60.5 |
| 18 | Minnesota | 60.0 |
| 19 | New York | 59.7 |
| 20 | Hawaii | 58.5 |
| 21 | Mississippi | 57.4 |
| 22 | Texas | 56.2 |
| 23 | Oklahoma | 54.4 |
| 24 | Rhode Island | 50.4 |
| 25 | Vermont | 50.0 |
| 26 | Idaho | 48.5 |
| 27 | Kentucky | 46.4 |
| 28 | Indiana | 45.3 |
| 29 | Ohio | 45.0 |
| 30 | Maine | 44.5 |
| 31 | Delaware | 42.0 |
| 32 | North Dakota | 40.6 |
| 33 | South Carolina | 40.0 |
| 34 | Tennessee | 38.9 |
`}
            </pre>
            <div className="sweep">
              <div className="seen">
                <h3>Mapping the Rise of AI Across State Government</h3>
                <div>
                  <img src="/ai-state-index/pennsylvania-shapiro-960.avif" alt="" loading="lazy" decoding="async" />
                </div>
              </div>
            </div>
            <div className="haze">
              <i></i>
              <i></i>
              <i></i>
            </div>
          </figure>
        </div>
      </section>
      <section className="row">
        <About of="motion" />
        <div className="card bare">
          <figure id="card-motion" tabIndex={0} role="group" aria-label="A row of photos that turns into other pages. Arrow keys move the row, Enter turns the page.">
            <div className="page" id="card-under">
              <div id="card-roll">
                <div className="track"></div>
              </div>
            </div>
            <div className="band"></div>
            <div className="win">
              <div className="page" id="card-over"></div>
            </div>
          </figure>
        </div>
      </section>
      <section className="row">
        <About of="lost" />
        <div className="card">
          <figure id="card-lost">
            <canvas aria-hidden="true"></canvas>
          </figure>
          <div className="line ends">
            <p>Page not found</p>
            <p className="many">
              <span>Home</span>
              <span>Work</span>
              <span>Photos</span>
              <span>About</span>
            </p>
          </div>
        </div>
      </section>
      <footer className="built">
        <h2>
          Built with{" "}
          <b aria-hidden="true">
            <span>React</span>
          </b>
        </h2>
        <ul>
          {TOOLS.map(({ name, box, d, wide }) => (
            <li key={name} role="img" aria-label={name}>
              <svg className={wide ? "wide" : undefined} viewBox={box} fill="currentColor" fillRule="evenodd" aria-hidden="true">
                <path d={d} />
              </svg>
            </li>
          ))}
        </ul>
        <p className="small-print">
          <Link to="/privacy">Privacy</Link>
          <Link to="/terms">Terms</Link>
          <Link to="/portrait">Portrait</Link>
        </p>
      </footer>
    </>
  );
}
