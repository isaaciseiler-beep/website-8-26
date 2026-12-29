import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import "./arrow-button.css";

/** A small grey button in the AI box's own style. Point at it and the arrow leaves as its twin arrives. */
export default function ArrowButton({ to, children }: { to: string; children: string }) {
  return (
    <Link className="arrow-button" to={to}>
      {children}
      <span className="arrow-button-window" aria-hidden="true"><ArrowRight strokeWidth={1.75} /><ArrowRight strokeWidth={1.75} /></span>
    </Link>
  );
}
