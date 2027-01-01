import { ChevronRight } from "lucide-react";
import { Link } from "react-router-dom";
import "./arrow-button.css";

export const Arrows = () => <span className="arrow-button-window" aria-hidden="true"><ChevronRight strokeWidth={2.1} /><ChevronRight strokeWidth={2.1} /></span>;

/** Words and an arrow. Point at it and the arrow leaves as its twin arrives. */
export default function ArrowButton({ to, children }: { to: string; children: string }) {
  return <Link className="arrow-button" to={to}>{children}<Arrows /></Link>;
}

/** The same link as a whole sentence, set large. With room, each clause gets its own line. The arrow stays with the last word. */
export function ArrowLine({ to, children }: { to: string; children: string }) {
  const at = children.lastIndexOf(" ") + 1;
  const clause = children.indexOf(", ") + 2;
  return <Link className="arrow-button arrow-line" to={to}><span className="arrow-line-clause">{children.slice(0, clause)}</span>{children.slice(clause, at)}<span className="arrow-line-end">{children.slice(at)}<Arrows /></span></Link>;
}
