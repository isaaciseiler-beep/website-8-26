import { type CSSProperties, Fragment } from "react";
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

/** The bio's paragraphs, with its one link. While it is being written, each word is its own piece with its turn on it, and takes the same room as before. */
export const Paragraphs = ({ lines, writing }: { lines: string[]; writing?: boolean }) => {
  let turn = 0;
  const words = (text: string) => !writing ? text : text.split(/(\s+)/).map((word, index) => word.trim() ? <span key={index} className="ask-word" style={{ "--turn": turn++ } as CSSProperties}>{word}</span> : word);
  return <>
    {lines.map((paragraph, at) => {
      // A breath between paragraphs.
      if (at) turn += 4;
      return <p key={paragraph}>{paragraph.split(/(Summation|co-founder)/).map(part =>
        part === "Summation" ? <a key={part} href="https://www.summation.com/" target="_blank" rel="noopener noreferrer">{words(part)}</a>
          : part === "co-founder" ? <span key={part} className="about-whole">{words(part)}</span> : <Fragment key={part}>{words(part)}</Fragment>)}</p>;
    })}
  </>;
};
