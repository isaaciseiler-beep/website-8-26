import { NEWS_LOGOS } from "./newsLogos";
import "./news-outlet.css";

/** A news outlet's logo, or its name where there is no clean logo. Screen readers always get the name. */
export default function NewsOutlet({ name }: { name: string }) {
  const logo = NEWS_LOGOS[name];
  if (!logo) return <span className="news-outlet">{name}</span>;
  return (
    <span className="news-outlet">
      <span className="sr-only">{name}</span>
      <svg viewBox={logo.box} style={{ height: `${logo.tall * 100}%` }} aria-hidden="true"><path d={logo.d} fillRule={logo.holes} /></svg>
    </span>
  );
}
