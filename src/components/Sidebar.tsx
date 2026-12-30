import { useOverlayFocus } from "@/hooks/useOverlayFocus";
import { useSiteChrome } from "@/lib/siteChrome";
import { useMotionPreference } from "@/hooks/useMotionPreference";
import { warmRoute } from "@/lib/routePreload";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronRight } from "lucide-react";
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

const IRIS = Array.from({ length: 6 }, (_, i) => [12 + 6.4 * Math.cos(i * Math.PI / 3), 12 + 6.4 * Math.sin(i * Math.PI / 3)]);
const BLADES = IRIS.map(([x, y], i) => { const [nx, ny] = IRIS[(i + 1) % 6]; return `M${x} ${y}L${x + (x - nx) * 9} ${y + (y - ny) * 9}`; }).join("");

/** A camera iris. It opens for light and closes for dark. */
const ThemeSwitch = () => {
  const { theme, setTheme } = useTheme();
  const other = theme === "dark" ? "light" : "dark";
  return (
    <button type="button" className="sidebar-bar-theme" data-theme={theme === "dark" ? "dark" : "light"} onClick={() => setTheme(other)} aria-label={`Switch to ${other} mode`}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <mask id="theme-iris">
          <rect width="24" height="24" fill="#fff" />
          <g><path d={`M${IRIS.map(point => point.join(" ")).join("L")}Z`} /><path d={BLADES} stroke="#000" strokeWidth="1.1" vectorEffect="non-scaling-stroke" /></g>
        </mask>
        <circle cx="12" cy="12" r="9.75" fill="currentColor" mask="url(#theme-iris)" />
      </svg>
    </button>
  );
};

/** The icons at the foot are one set: solid shapes, the same height, the same grey. */
const Mark = ({ d, box = "0 0 24 24", bolder }: { d: string; box?: string; bolder?: number }) => <svg viewBox={box} fill="currentColor" stroke={bolder ? "currentColor" : undefined} strokeWidth={bolder} aria-hidden="true"><path d={d} /></svg>;
const MAIL = "M3.4 4h17.2A2.4 2.4 0 0 1 23 6.3l-11 6.3L1 6.3A2.4 2.4 0 0 1 3.4 4zM1 8.5l10.5 6a1 1 0 0 0 1 0l10.5-6v9.1a2.4 2.4 0 0 1-2.4 2.4H3.4A2.4 2.4 0 0 1 1 17.6z";
const GOODREADS = "M11.43 23.995c-3.608-.208-6.274-2.077-6.448-5.078.695.007 1.375-.013 2.07-.006.224 1.342 1.065 2.43 2.683 3.026 1.583.496 3.737.46 5.082-.174 1.351-.636 2.145-1.822 2.503-3.577.212-1.042.236-1.734.231-2.92l-.005-1.631h-.059c-1.245 2.564-3.315 3.53-5.59 3.475-5.74-.054-7.68-4.534-7.528-8.606.01-5.241 3.22-8.537 7.557-8.495 2.354-.14 4.605 1.362 5.554 3.37l.059.002.002-2.918 2.099.004-.002 15.717c-.193 7.04-4.376 7.89-8.209 7.811zm6.1-15.633c-.096-3.26-1.601-6.62-5.503-6.645-3.954-.017-5.625 3.592-5.604 6.85-.013 3.439 1.643 6.305 4.703 6.762 4.532.591 6.551-3.411 6.404-6.967z";
const LINKEDIN = "M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452z";
const GITHUB = "M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12";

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
  { id: "goodreads", label: "Goodreads", href: "https://www.goodreads.com/user/show/205879141-isaac-seiler", icon: <Mark d={GOODREADS} box="-.4 -.4 24.8 24.8" bolder={0.7} /> },
  { id: "linkedin", label: "LinkedIn", href: LINKEDIN_URL, icon: <Mark d={LINKEDIN} box="2.2 1.6 19.6 19.6" /> },
  { id: "github", label: "GitHub", href: GITHUB_URL, icon: <Mark d={GITHUB} /> },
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
            <a href={CONTACT_MAILTO} aria-label="Email"><Mark d={MAIL} /></a>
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
