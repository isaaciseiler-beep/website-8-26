import { createPortal } from "react-dom";
import { motion } from "framer-motion";
import { ChevronRight } from "lucide-react";
import { Link } from "react-router-dom";
import Logo from "@/components/Logo";
import { useNavigationMotion } from "@/hooks/useMotionPreference";
import { useSiteChrome } from "@/lib/siteChrome";

export interface SiteHeaderProps {
  open: boolean;
  onToggle: () => void;
}


export const SiteHeaderSurface = ({ open, onToggle }: SiteHeaderProps) => {
  const navigationMotion = useNavigationMotion(open);
  // Blend against the actual page, outside route transforms and isolated panels.
  return createPortal(
    <header className="site-header-xray fixed left-0 top-0 z-[60] flex items-center gap-1 px-6 py-4">
      <Link to="/" state={open ? { sidebarOpen: true } : undefined} className="site-home-link" aria-label="IIS home">
        <Logo />
      </Link>
      <motion.button
        onClick={onToggle}
        className="site-nav-toggle-xray flex h-5 w-5 items-center justify-center"
        data-overlay-trigger="sidebar"
        aria-label="Toggle menu"
        aria-expanded={open}
        animate={{ rotate: open ? 180 : 0 }}
        transition={navigationMotion}
      >
        <ChevronRight className="h-3.5 w-3.5" />
      </motion.button>
    </header>, document.body);
};

export default function SiteHeader(props: SiteHeaderProps) {
  const shared = useSiteChrome('header', props);
  return shared ? null : <SiteHeaderSurface {...props} />;
}
