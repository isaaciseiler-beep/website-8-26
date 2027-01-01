import { type CSSProperties, Fragment } from "react";
import { Link } from "react-router-dom";
import type { Line } from "@/lib/resume";

/** Splits words into pieces that each have their turn, and take the same room as before. */
const inTurn = (writing?: boolean) => {
  let turn = 0;
  return {
    /** A breath between parts. */
    rest: (turns: number) => { turn += turns; },
    words: (text: string) => !writing ? text : text.split(/(\s+)/).map((word, index) => word.trim() ? <span key={index} className="ask-word" style={{ "--turn": turn++ } as CSSProperties}>{word}</span> : word),
  };
};

/** The résumé as plain text, with formal names. While it is being written, it goes entry by entry, and across each one. */
export const Rows = ({ lines, writing, unseen }: { lines: Line[]; writing?: boolean; /** Only for screen readers, so Tab never stops on a link nobody can see. */ unseen?: boolean }) => {
  const { rest, words } = inTurn(writing);
  return (
    <ul>
      {lines.map(({ name, full, detail, years, href }, at) => {
        if (at) rest(2);
        return <li key={name}>
          <span>{href ? <Link to={href} {...(unseen ? { tabIndex: -1 } : {})}>{words(full ?? name)}</Link> : words(full ?? name)}</span>
          {detail && <span className="about-detail">{words(detail)}</span>}
          {years && <span className="about-years">{words(years)}</span>}
        </li>;
      })}
    </ul>
  );
};

/** The bio's paragraphs, with its one link. */
export const Paragraphs = ({ lines, writing }: { lines: string[]; writing?: boolean }) => {
  const { rest, words } = inTurn(writing);
  return <>
    {lines.map((paragraph, at) => {
      if (at) rest(4);
      return <p key={paragraph}>{paragraph.split(/(Summation|co-founder)/).map(part =>
        part === "Summation" ? <a key={part} href="https://www.summation.com/" target="_blank" rel="noopener noreferrer">{words(part)}</a>
          : part === "co-founder" ? <span key={part} className="about-whole">{words(part)}</span> : <Fragment key={part}>{words(part)}</Fragment>)}</p>;
    })}
  </>;
};
