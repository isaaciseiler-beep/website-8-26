import type { ButtonHTMLAttributes } from "react";
import { X } from "lucide-react";
import "./arrow-button.css";

/** The X at the top right. It is drawn like the chevron beside the logo and sits on the same line. */
export default function CornerClose({ className = "", ...button }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button type="button" {...button} className={`corner-close ${className}`}><X strokeWidth={1.65} aria-hidden="true" /></button>;
}
