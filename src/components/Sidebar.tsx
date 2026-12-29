import { useOverlayFocus } from "@/hooks/useOverlayFocus";
import { useSiteChrome } from "@/lib/siteChrome";
import { useMotionPreference } from "@/hooks/useMotionPreference";
import { warmRoute } from "@/lib/routePreload";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { BookOpen, ChevronLeft, ChevronRight, Mail, Moon, Sun } from "lucide-react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useTheme, type Theme } from "@/components/ThemeProvider";
import SidebarSearch from "@/components/SidebarSearch";
import { CONTACT_MAILTO, GITHUB_URL, LINKEDIN_URL } from "@/lib/site";
import { scrollToPageSection } from "@/lib/scroll";
import { isSiteOverlayOpen, setSiteOverlayOpen } from "@/lib/siteOverlay";
import { MOTION_DURATION, MOTION_EASE, MOTION_EASE_ENTER } from "@/lib/motion";

const EASE = MOTION_EASE_ENTER;
const EASE_TEXT = MOTION_EASE;

const themeOptions = [
  { value: "light" as const, label: "Light", icon: Sun },
  { value: "dark" as const, label: "Dark", icon: Moon },
];

const ThemeSwitch = () => {
  const { theme, setTheme } = useTheme();

  return (
    <div
      className="theme-switch relative grid h-9 w-[152px] grid-cols-2 overflow-hidden rounded-[7px] bg-foreground/[0.06] p-[3px]"
      role="radiogroup"
      aria-label="Appearance"
    >
      {themeOptions.map((opt) => {
        const active = theme === opt.value;
        return (
          <button
            key={opt.value}
            type="button"
            role="radio"
            onClick={() => setTheme(opt.value as Theme)}
            className={`relative z-10 flex items-center justify-center transition-colors duration-300 ${
              active ? "text-background" : "text-foreground"
            }`}
            aria-label={opt.label}
            aria-checked={active}
            tabIndex={active ? 0 : -1}
            onKeyDown={event => {
              if (!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'].includes(event.key)) return;
              event.preventDefault();
              const next = event.key === 'Home' ? 'light' : event.key === 'End' ? 'dark' : opt.value === 'light' ? 'dark' : 'light';
              setTheme(next);
              event.currentTarget.parentElement?.querySelector<HTMLButtonElement>(`[aria-label="${next === 'light' ? 'Light' : 'Dark'}"]`)?.focus();
            }}
          >
            {active ? (
              <motion.span
                layoutId="appearance-switch-indicator"
                className="theme-switch-indicator absolute inset-0 rounded-[7px] bg-primary"
                transition={{ type: "tween", duration: MOTION_DURATION.base, ease: MOTION_EASE }}
              />
            ) : null}
            <opt.icon className="relative z-10 h-[15px] w-[15px]" strokeWidth={1.6} />
          </button>
        );
      })}
    </div>
  );
};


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
  { id: "writing", label: "Writing", href: "/writing" },
  { id: "photos", label: "Photos", href: "/photos" },
  { id: "music", label: "Music", href: "/photos/music" },
];

const socialLinks = [
  { id: "goodreads", label: "Goodreads", href: "https://www.goodreads.com/user/show/205879141-isaac-seiler", icon: <BookOpen className="h-[17px] w-[17px]" strokeWidth={1.5} /> },
  {
    id: "linkedin", label: "LinkedIn", href: LINKEDIN_URL,
    icon: <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4"><path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 01-2.063-2.065 2.064 2.064 0 112.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/></svg>,
  },
  {
    id: "github", label: "GitHub", href: GITHUB_URL,
    icon: <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4"><path d="M12 0C5.374 0 0 5.373 0 12c0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23A11.509 11.509 0 0112 5.803c1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576C20.566 21.797 24 17.3 24 12c0-6.627-5.373-12-12-12z"/></svg>,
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
  // Escape steps back through the panel: it clears a search first, then closes.
  useOverlayFocus(open, "sidebar", () => { if (query) setQuery(""); else (onClose ?? onToggle)(); });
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
  const isOnMusic = location.pathname === "/photos/music";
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
        // The new page arrives where the old one stood, then both slide back together.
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

  // Park the invisible menu offscreen before restoring its ordinary slide,
  // so finishing the fade cannot reveal a sliding panel.
  useEffect(() => {
    if (handoff !== 'fade' && handoff !== 'park') return;
    const timer = window.setTimeout(() => setHandoff(handoff === 'fade' ? 'park' : null), handoff === 'park' ? 50 : reduced ? 0 : MOTION_DURATION.panel * 1000);
    return () => window.clearTimeout(timer);
  }, [handoff, reduced]);

  // A search stays readable until the menu has left.
  useEffect(() => {
    if (open) return;
    const timer = window.setTimeout(() => setQuery(""), MOTION_DURATION.pan * 1000);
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

  const handleSocialClick = (href: string) => {
    if (href.startsWith("http")) window.open(href, "_blank", "noopener");
    else window.location.href = href;
  };

  const toggleChildren = (id: string) => {
    setExpandedItems((current) => (current[id] ? {} : { [id]: true }));
  };

  const isItemActive = (item: SitemapItem) => {
    if (location.pathname.startsWith("/writing") && item.id === "writing") return true;
    if (isOnPhotos && item.id === "photos") return true;
    if (isOnMusic && item.id === "music") return true;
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
          transition={{ duration: 0.3, ease: EASE_TEXT }}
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
        className={`site-sidebar-panel fixed inset-y-0 right-0 z-[45] isolate flex h-[100dvh] flex-col justify-between overflow-y-auto overscroll-contain ${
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
        <button type="button" className="sidebar-close" onClick={() => close.current()} aria-label="Close menu"><ChevronLeft aria-hidden="true" strokeWidth={1.65} /></button>
        <SidebarSearch query={query} onQueryChange={setQuery} open={open}>
        <div className="block flex-none">
              <div className="relative flex flex-col gap-0.5">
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

            <motion.div
              className="mt-auto block pt-10"
              initial={false}
            >
              <div>
                <p className="sidebar-section-label">Get in Touch</p>
                <div
                  className="theme-switch relative grid h-9 w-[152px] grid-cols-4 overflow-hidden rounded-[7px] bg-foreground/[0.06] p-[3px]"
                  role="group"
                  aria-label="Contact links"
                >
                  <button
                    onClick={() => { window.location.href = CONTACT_MAILTO; }}
                    className="sidebar-icon-link"
                    aria-label="Contact"
                  >
                    <Mail className="w-[18px] h-[18px]" strokeWidth={1.5} />
                  </button>
                  {socialLinks.map((link) => (
                    <button
                      key={link.id}
                      onClick={() => handleSocialClick(link.href)}
                      className="sidebar-icon-link"
                      aria-label={link.label}
                    >
                      {link.icon}
                    </button>
                  ))}
                </div>
              </div>
              <div className="mt-6 shrink-0">
                <p className="sidebar-section-label">Appearance</p>
                <div className="flex justify-start">
                  <ThemeSwitch />
                </div>
              </div>
            </motion.div>
        </SidebarSearch>
      </nav>
    </>
  );
};

export default function Sidebar(props: SidebarProps) {
  const shared = useSiteChrome('sidebar', props);
  return shared ? null : <SidebarSurface {...props} />;
}
export type { SitemapItem };
