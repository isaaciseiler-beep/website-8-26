import { useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { motion } from "framer-motion";
import { ChevronRight } from "lucide-react";
import { Link } from "react-router-dom";
import Logo from "@/components/Logo";
import { XRAY_UNDER } from "@/lib/xray";
import { AT_ADMIN, SITE } from "@/lib/adminAddress";
import "./arrow-button.css";
import { useNavigationMotion } from "@/hooks/useMotionPreference";
import { useSiteChrome } from "@/lib/siteChrome";

export interface SiteHeaderProps {
  open?: boolean;
  /** Without it, there is no menu to open, only the way home. */
  onToggle?: () => void;
}

/** Ahead of the page in the document, so the menu is the first thing the Tab key reaches. */
const beforePage = () => {
  const root = document.getElementById("root");
  if (!root) return document.body;
  const before = document.getElementById("site-header") ?? document.createElement("div");
  before.id = "site-header";
  if (!before.isConnected) root.before(before);
  return before;
};

export const SiteHeaderSurface = ({ open = false, onToggle }: SiteHeaderProps) => {
  const navigationMotion = useNavigationMotion(open);
  const [place] = useState(beforePage);
  // Blend against the actual page, outside route transforms and isolated panels.
  const placed = "site-header-xray fixed left-0 top-0 z-[60] flex items-center px-6 py-4";
  const chevron: ReactNode = <motion.span className="block" animate={{ rotate: open ? 180 : 0 }} transition={navigationMotion}><ChevronRight strokeWidth={2.1} /></motion.span>;
  return createPortal(<>
    {XRAY_UNDER.map(step => <div key={step} className={placed} data-xray={step} aria-hidden="true">
      <span className="site-home-link"><Logo /></span>
      {onToggle && <span className="site-nav-toggle-xray">{chevron}</span>}
    </div>)}
    <header className={placed}>
      <Link to={AT_ADMIN ? SITE : "/"} className="site-home-link" aria-label="IIS home">
        <Logo />
      </Link>
      {onToggle && <button
        onClick={onToggle}
        className="site-nav-toggle-xray"
        data-overlay-trigger="sidebar"
        aria-label="Toggle menu"
        aria-expanded={open}
      >
        {chevron}
      </button>}
    </header>
  </>, place);
};

export default function SiteHeader(props: SiteHeaderProps) {
  const shared = useSiteChrome('header', props);
  return shared ? null : <SiteHeaderSurface {...props} />;
}
