import { Link } from "react-router-dom";
import type { Line } from "@/lib/resume";

/** The résumé as plain text, with formal names. */
export const Rows = ({ lines }: { lines: Line[] }) => (
  <ul>
    {lines.map(({ name, full, detail, years, href }) => (
      <li key={name}>
        <span>{href ? <Link to={href}>{full ?? name}</Link> : full ?? name}</span>
        {detail && <span className="about-detail">{detail}</span>}
        {years && <span className="about-years">{years}</span>}
      </li>
    ))}
  </ul>
);

/** The bio's paragraphs, with its one link. */
export const Paragraphs = ({ lines }: { lines: string[] }) => <>
  {lines.map(paragraph => <p key={paragraph}>{paragraph.split(/(Summation|co-founder)/).map(part =>
    part === "Summation" ? <a key={part} href="https://www.summation.com/" target="_blank" rel="noopener noreferrer">{part}</a>
      : part === "co-founder" ? <span key={part} className="about-whole">{part}</span> : part)}</p>)}
</>;
