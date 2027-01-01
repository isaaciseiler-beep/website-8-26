import { createPortal } from "react-dom";
import { motion } from "framer-motion";
import { ChevronRight } from "lucide-react";
import { Link } from "react-router-dom";
import Logo from "@/components/Logo";
import { AT_ADMIN, SITE } from "@/lib/adminAddress";
import "./arrow-button.css";
import { useNavigationMotion } from "@/hooks/useMotionPreference";
import { useSiteChrome } from "@/lib/siteChrome";

export interface SiteHeaderProps {
  open?: boolean;
  /** Without it, there is no menu to open, only the way home. */
  onToggle?: () => void;
}

export const SiteHeaderSurface = ({ open = false, onToggle }: SiteHeaderProps) => {
  const navigationMotion = useNavigationMotion(open);
  // Blend against the actual page, outside route transforms and isolated panels.
  return createPortal(
    <header className="site-header-xray fixed left-0 top-0 z-[60] flex items-center px-6 py-4">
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
        <motion.span className="block" animate={{ rotate: open ? 180 : 0 }} transition={navigationMotion}><ChevronRight strokeWidth={2.1} /></motion.span>
      </button>}
    </header>, document.body);
};

export default function SiteHeader(props: SiteHeaderProps) {
  const shared = useSiteChrome('header', props);
  return shared ? null : <SiteHeaderSurface {...props} />;
}
