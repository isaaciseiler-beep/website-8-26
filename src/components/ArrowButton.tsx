import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import "./arrow-button.css";

/** A small grey button in the AI box's own style. Point at it and the arrow leaves as its twin arrives. */
export default function ArrowButton({ to, plain, children }: { to: string; /** Only the words and the arrow, no grey behind them. */ plain?: boolean; children: string }) {
  return (
    <Link className={`arrow-button${plain ? " arrow-button--plain" : ""}`} to={to}>
      {children}
      <span className="arrow-button-window" aria-hidden="true"><ArrowRight strokeWidth={1.75} /><ArrowRight strokeWidth={1.75} /></span>
    </Link>
  );
}
