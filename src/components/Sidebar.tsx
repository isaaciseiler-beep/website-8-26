import { useOverlayFocus } from "@/hooks/useOverlayFocus";
import { useSiteChrome } from "@/lib/siteChrome";
import { useMotionPreference } from "@/hooks/useMotionPreference";
import { warmRoute } from "@/lib/routePreload";
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { BookOpen, ChevronRight, Mail } from "lucide-react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useTheme } from "@/components/ThemeProvider";
import { WRITING_OPEN } from "@/lib/writing.mjs";
import SidebarSearch from "@/components/SidebarSearch";
import { CONTACT_MAILTO, GITHUB_URL, LINKEDIN_URL } from "@/lib/site";
import { scrollToPageSection } from "@/lib/scroll";
import { isSiteOverlayOpen, setSiteOverlayOpen } from "@/lib/siteOverlay";
import { MOTION_DURATION, MOTION_EASE, MOTION_EASE_ENTER } from "@/lib/motion";

const EASE = MOTION_EASE_ENTER;
const EASE_TEXT = MOTION_EASE;

/** A half-filled disc. It turns over as the theme does. */
const ThemeSwitch = () => {
  const { theme, setTheme } = useTheme();
  const other = theme === "dark" ? "light" : "dark";
  return (
    <button type="button" className="sidebar-bar-theme" data-theme={theme === "dark" ? "dark" : "light"} onClick={() => setTheme(other)} aria-label={`Switch to ${other} mode`}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="1.5" /><path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor" />
      </svg>
    </button>
  );
};

/** The five icons at the foot are one set: the same box, the same line, the same grey. */
const Line = ({ children }: { children: ReactNode }) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>;

interface SitemapItem {
  id: string;
  label: string;
  scrollTo?: string;
  href?: string;
  children?: { id: string; label: string; href: string }[];
}

export const sitemapItems: SitemapItem[] = [
  { id: "about", label: "About", href: "/about" },
  { id: "projects", label: "Work", href: "/work" },
  ...(WRITING_OPEN ? [{ id: "writing", label: "Writing", href: "/writing" }] : []),
  { id: "photos", label: "Photos", href: "/photos" },
];

const socialLinks = [
  { id: "goodreads", label: "Goodreads", href: "https://www.goodreads.com/user/show/205879141-isaac-seiler", icon: <BookOpen strokeWidth={1.5} /> },
  {
    id: "linkedin", label: "LinkedIn", href: LINKEDIN_URL,
    icon: <Line><rect x="3" y="3" width="18" height="18" rx="2.5" /><path d="M7.5 10.75v5.75M7.5 7.5v.01M11.25 16.5v-5.75M11.25 13.25a2.6 2.6 0 0 1 5.25 0v3.25" /></Line>,
  },
  {
    id: "github", label: "GitHub", href: GITHUB_URL,
    icon: <Line><path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.4 5.4 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4" /><path d="M9 18c-4.51 2-5-2-7-2" /></Line>,
  },

];

export interface SidebarProps {
  open: boolean;
  onToggle: () => void;
  onClose?: () => void;
  activeSection?: string;
  showToggle?: boolean;
}

export const SidebarSurface = ({ open, onToggle, onClose, activeSection, showToggle = true }: SidebarProps) => {
  const [query, setQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const foldSearch = () => { setQuery(""); setSearchOpen(false); };
  // Escape steps back through the panel: it clears the search, folds it, then closes.
  useOverlayFocus(open, "sidebar", () => { if (query) setQuery(""); else if (searchOpen) foldSearch(); else (onClose ?? onToggle)(); });
  const reduced = useMotionPreference();
  const navigate = useNavigate();
  const location = useLocation();
  const [expandedItems, setExpandedItems] = useState<Record<string, boolean>>({});
  const [handoff, setHandoff] = useState<'waiting' | 'fade' | 'park' | null>(null);
  const pendingNavigation = useRef(false);
  const previousOpen = useRef(open);
  const close = useRef(onClose ?? onToggle);
  close.current = onClose ?? onToggle;
  const isOnPhotos = location.pathname === "/photos";
  const isOnWork = location.pathname === "/work" || location.pathname.startsWith("/projects/");

  useEffect(() => {
    const prepare = () => {
      // Keep the full-width menu in place until the destination is ready
      // beneath it. Ordinary dismissal retains its own motion.
      pendingNavigation.current = true;
      setHandoff('waiting');
    };
    const ready = () => {
      const covered = pendingNavigation.current;
      pendingNavigation.current = false;
      if (!covered || window.innerWidth >= 768) {
        setHandoff(null);
        // The new page is in place before the menu fades.
        if (isSiteOverlayOpen()) requestAnimationFrame(() => close.current());
        return;
      }
      setHandoff('fade');
      close.current();
      requestAnimationFrame(() => {
        if (isSiteOverlayOpen()) return;
        const subject = document.querySelector<HTMLElement>('main h1') ?? document.querySelector<HTMLElement>('main');
        subject?.setAttribute('tabindex', '-1');
        subject?.focus({ preventScroll: true });
      });
    };
    window.addEventListener('site-sidebar-navigation', prepare);
    window.addEventListener('site-page-ready', ready);
    return () => {
      window.removeEventListener('site-sidebar-navigation', prepare);
      window.removeEventListener('site-page-ready', ready);
    };
  }, []);

  useLayoutEffect(() => {
    document.body.toggleAttribute('data-sidebar-navigation-fade', handoff !== null);
    return () => document.body.removeAttribute('data-sidebar-navigation-fade');
  }, [handoff]);

  useEffect(() => {
    const reopened = open && !previousOpen.current;
    previousOpen.current = open;
    if (!open && handoff === 'waiting') {
      pendingNavigation.current = false;
      setHandoff('fade');
    } else if (reopened && (handoff === 'fade' || handoff === 'park')) {
      setHandoff(null);
    }
  }, [open, handoff]);

  useLayoutEffect(() => {
    setSiteOverlayOpen("sidebar", open);
    window.dispatchEvent(new CustomEvent("site-sidebar-state", { detail: { open } }));
    return () => {
      setSiteOverlayOpen("sidebar", false);
    };
  }, [open]);

  // Rest the invisible menu before restoring its ordinary fade.
  useEffect(() => {
    if (handoff !== 'fade' && handoff !== 'park') return;
    const timer = window.setTimeout(() => setHandoff(handoff === 'fade' ? 'park' : null), handoff === 'park' ? 50 : reduced ? 0 : MOTION_DURATION.panel * 1000);
    return () => window.clearTimeout(timer);
  }, [handoff, reduced]);

  // A search stays readable until the menu has left.
  useEffect(() => {
    if (open) return;
    const timer = window.setTimeout(foldSearch, MOTION_DURATION.panel * 1000);
    return () => window.clearTimeout(timer);
  }, [open]);

  useEffect(() => {
    const activeParents = sitemapItems.reduce<Record<string, boolean>>((acc, item) => {
      if (item.children?.some((child) => location.pathname === child.href)) {
        acc[item.id] = true;
      }
      return acc;
    }, {});

    if (Object.keys(activeParents).length) {
      const [activeParent] = Object.keys(activeParents);
      if (activeParent) {
        setExpandedItems({ [activeParent]: true });
      }
    }
  }, [location.pathname]);

  const handleItemClick = (item: SitemapItem) => {
    if (item.scrollTo) {
      if (location.pathname !== "/") {
        navigate("/");
        setTimeout(() => {
          scrollToPageSection(item.scrollTo!);
        }, 100);
      } else {
        scrollToPageSection(item.scrollTo);
      }
    }
    if (item.href) navigate(item.href);
  };

  const handleChildClick = (child: { href: string }) => {
    navigate(child.href);
  };

  const toggleChildren = (id: string) => {
    setExpandedItems((current) => (current[id] ? {} : { [id]: true }));
  };

  const isItemActive = (item: SitemapItem) => {
    if (location.pathname.startsWith("/writing") && item.id === "writing") return true;
    if (isOnPhotos && item.id === "photos") return true;
    if (isOnWork && item.id === "projects") return true;
    if (activeSection && activeSection === item.id) return true;
    return false;
  };

  const isChildActive = (child: { id: string; href: string }) => {
    if (location.pathname === "/photos" && child.id === "portfolio") return true;
    return location.pathname === child.href;
  };


  return (
    <>
      {showToggle ? (
        <motion.button
          onClick={onToggle}
          className="site-corner relative z-[60] flex h-5 w-5 items-center justify-center text-foreground transition-colors duration-200 hover:text-foreground/60"
          aria-label="Toggle menu"
          animate={{ rotate: open ? 180 : 0 }}
          transition={{ duration: reduced ? 0 : MOTION_DURATION.panel, ease: EASE_TEXT }}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-3.5 w-3.5">
            <path d="m9 18 6-6-6-6" />
          </svg>
        </motion.button>
      ) : null}

      <nav
        data-site-overlay="sidebar"
        data-shown={open || handoff === 'fade' || handoff === 'waiting' || undefined}
        data-handoff={handoff ?? undefined}
        aria-label="Main navigation"
        className={`site-sidebar-panel fixed inset-y-0 left-0 z-[45] isolate flex h-[100dvh] flex-col justify-between overflow-y-auto overscroll-contain ${
          open ? "pointer-events-auto" : "pointer-events-none"
        }`}
        aria-hidden={!open}
        {...(!open ? { inert: "" } : {})}
        onClick={event => {
          // A link to the page you are on has nothing to load, so it only closes the menu.
          const link = (event.target as Element).closest('a');
          if (link?.getAttribute('href') === location.pathname) close.current();
        }}
      >
        <div className="menu-block"><SidebarSearch query={query} onQueryChange={setQuery} open={open} expanded={searchOpen} onExpand={setSearchOpen}>
        <div className="block flex-none">
              <div className="relative flex flex-col">
                {sitemapItems.map((item) => {
                  const active = isItemActive(item);
                  const hasChildren = Boolean(item.children?.length);
                  const expanded = Boolean(expandedItems[item.id]);
                  return (
                    <div key={item.id}>
                      <motion.div
                        initial={false}
                        className="flex items-center gap-2"
                      >
                        {item.href ? <Link
                          to={item.href}
                          onPointerEnter={() => warmRoute(item.href!)}
                          onFocus={() => warmRoute(item.href!)}
                          aria-current={active ? "page" : undefined}
                          className={`sidebar-main-nav-item sidebar-destination origin-left py-1.5 text-left text-foreground ${active ? "is-current" : ""}`}
                        >{item.label}</Link> : <button
                          onClick={() => handleItemClick(item)}
                          className="sidebar-main-nav-item origin-left py-1.5 text-left text-foreground"
                        >{item.label}</button>}

                        {hasChildren ? (
                          <motion.button
                            type="button"
                            onClick={() => toggleChildren(item.id)}
                            aria-label={`${expanded ? "Collapse" : "Expand"} ${item.label} links`}
                            aria-expanded={expanded}
                            aria-controls={`sidebar-${item.id}-children`}
                            className={`sidebar-main-nav-item site-corner flex h-[0.9em] w-[0.9em] items-center justify-center transition-colors duration-300 ${
                              active ? "text-foreground" : "text-foreground"
                            }`}
                            animate={{ rotate: expanded ? 90 : 0 }}
                            transition={{ duration: reduced ? 0 : MOTION_DURATION.fast, ease: EASE_TEXT }}
                          >
                            <ChevronRight className="h-[0.5625em] w-[0.5625em]" strokeWidth={1.65} />
                          </motion.button>
                        ) : null}
                      </motion.div>

                      <AnimatePresence initial={false}>
                        {hasChildren && expanded ? (
                          <motion.div
                            id={`sidebar-${item.id}-children`}
                            className="overflow-hidden"
                            initial={{ height: 0, opacity: 0, y: -4 }}
                            animate={{ height: "auto", opacity: 1, y: 0 }}
                            exit={{ height: 0, opacity: 0, y: -5 }}
                            transition={{ duration: reduced ? 0 : MOTION_DURATION.base, ease: EASE_TEXT }}
                          >
                            {item.children?.map((child) => {
                              const childActive = isChildActive(child);
                              return (
                                <motion.button
                                  key={child.id}
                                  initial={false}
                                  animate={{ opacity: 1 }}
                                  exit={{ opacity: 0 }}
                                  transition={{ duration: 0.34, ease: EASE }}
                                  onClick={() => handleChildClick(child)}
                                  className={`sidebar-main-nav-item block origin-left py-1.5 pl-6 text-left transition-colors duration-300 md:pl-4 ${
                                    childActive ? "text-foreground" : "text-foreground"
                                  }`}
                                >
                                  {child.label}
                                </motion.button>
                              );
                            })}
                          </motion.div>
                        ) : null}
                      </AnimatePresence>
                    </div>
                  );
                })}
              </div>
            </div>

        </SidebarSearch></div>
        {/* It shares its place with the AI box: same size, same spot, same grey. */}
        <div className="sidebar-bar">
          <div className="sidebar-bar-links" role="group" aria-label="Contact links">
            <a href={CONTACT_MAILTO} aria-label="Email"><Mail strokeWidth={1.5} /></a>
            {socialLinks.map(link => <a key={link.id} href={link.href} target="_blank" rel="noopener noreferrer" aria-label={link.label}>{link.icon}</a>)}
          </div>
          <ThemeSwitch />
        </div>
      </nav>
    </>
  );
};

export default function Sidebar(props: SidebarProps) {
  const shared = useSiteChrome('sidebar', props);
  return shared ? null : <SidebarSurface {...props} />;
}
export type { SitemapItem };
