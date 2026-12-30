import { type FormEvent, type KeyboardEvent, type ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronRight, X } from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useMotionPreference } from "@/hooks/useMotionPreference";
import { MOTION_DURATION, MOTION_EASE } from "@/lib/motion";
import type { SearchAnswer, SearchGroup, SearchResult } from "@/lib/searchIndex";
import { warmRoute } from "@/lib/routePreload";

type SearchIndexModule = typeof import("@/lib/searchIndex");

const NONE: SearchAnswer = { groups: [], close: false };
/** Real things to look for, when a search finds nothing. */
const IDEAS = ["OpenAI", "Congress", "Taiwan", "Journalism"];
/** A pause this long means the word is finished. Until then, no results is not worth saying. */
const PAUSE = 500;
let searchIndexPromise: Promise<SearchIndexModule> | null = null;
const loadSearchIndex = () => {
  searchIndexPromise ??= import("@/lib/searchIndex").catch(error => { searchIndexPromise = null; throw error; });
  return searchIndexPromise;
};
const rowId = (id: string) => `search-${id}`;
const countOf = (groups: SearchGroup[]) => groups.reduce((total, group) => total + group.results.length, 0);

interface SearchResultsProps {
  groups: SearchGroup[];
  active: boolean;
  ready: boolean;
  /** Nothing matched, so these are the closest things. */
  close?: boolean;
  /** The row Enter opens. */
  chosen?: string;
  stateFor?: (result: SearchResult) => object | undefined;
  onSelect: () => void;
  onChoose?: (id: string) => void;
  onIdea?: (idea: string) => void;
}

export const SearchResults = ({ groups, active, ready, close, chosen, stateFor, onSelect, onChoose, onIdea }: SearchResultsProps) => {
  const reduced = useMotionPreference();
  const count = countOf(groups);
  const announcement = !active ? ""
    : !ready ? "Searching…"
    : count ? `${count} ${close ? "close " : ""}${count === 1 ? "result" : "results"} available.`
    : "No matches. Try a project, topic, or location.";
  // Rows that stay glide to their new place, and new ones fade in.
  const move = {
    initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0, transition: { duration: reduced ? 0 : 0.1 } },
    transition: { duration: reduced ? 0 : MOTION_DURATION.base, ease: MOTION_EASE },
  };

  return <>
    <p className="sr-only" role="status" aria-atomic="true">{announcement}</p>
    <div className="sidebar-results" {...(!active ? { inert: "" } : {})}>
      {ready && !count && <div className="site-search-state"><p>Nothing by that name. Try one of these.</p>
        {IDEAS.map(idea => <button key={idea} type="button" onClick={() => onIdea?.(idea)}>{idea}</button>)}</div>}
      <div id="site-search-results" role="listbox" aria-label="Search results">
        <AnimatePresence initial={false} mode="popLayout">
          {ready && groups.filter(group => group.results.length).flatMap(group => [
            <motion.p key={group.category} layout={reduced ? false : "position"} {...move} role="presentation" className="site-search-category">{close ? `Closest in ${group.label.toLowerCase()}` : group.label}</motion.p>,
            ...group.results.map(result => {
              const warm = () => { if (!result.external) void warmRoute(result.href); };
              const row = {
                id: rowId(result.id), role: "option", "aria-selected": result.id === chosen, "data-active": result.id === chosen || undefined, className: "site-search-result", onClick: onSelect,
                onPointerMove: () => { if (result.id !== chosen) onChoose?.(result.id); }, onPointerEnter: warm, onFocus: () => { warm(); onChoose?.(result.id); },
              };
              return <motion.div key={result.id} layout={reduced ? false : "position"} {...move} role="presentation">
                {result.external
                  ? <a {...row} href={result.href} target="_blank" rel="noopener noreferrer"><span>{result.title}<ChevronRight strokeWidth={1.65} aria-label="External link" /></span></a>
                  : <Link {...row} to={result.href} state={stateFor?.(result)}><span>{result.title}</span></Link>}
              </motion.div>;
            }),
          ])}
        </AnimatePresence>
      </div>
    </div>
  </>;
};

interface SidebarSearchProps {
  query: string;
  onQueryChange: (query: string) => void;
  open: boolean;
  /** At rest the search is only its icon. */
  expanded: boolean;
  onExpand: (expanded: boolean) => void;
  children: ReactNode;
}

/** Search lives inside the menu. Typing replaces the menu below it with results. */
export default function SidebarSearch({ query, onQueryChange, open, expanded, onExpand, children }: SidebarSearchProps) {
  const [index, setIndex] = useState<SearchIndexModule | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const searching = query.trim().length > 0;

  // The last search stays drawn while its results fade out.
  const lastQuery = useRef("");
  if (searching) lastQuery.current = query;
  const typed = searching ? query : lastQuery.current;
  const found = useMemo(() => index && typed ? index.findOnSite(typed, 5) : NONE, [index, typed]);
  const empty = Boolean(index) && searching && !found.groups.length;

  // Between letters the last results hold still. Only a finished word that finds nothing says so.
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    setPaused(false);
    if (!empty || query.trim().length < 3) return;
    const timer = window.setTimeout(() => setPaused(true), PAUSE);
    return () => window.clearTimeout(timer);
  }, [empty, query]);
  const held = useRef(NONE);
  if (found.groups.length) held.current = found;
  else if (!searching && !typed) held.current = NONE;
  const shown = empty && !paused ? held.current : found;
  const waiting = !index || empty && !paused && !held.current.groups.length;

  // The first result is the one Enter opens, until the arrows or the pointer choose another.
  const rows = shown.groups.flatMap(group => group.results);
  const [choice, setChoice] = useState<string>();
  const chosen = rows.find(row => row.id === choice) ?? rows[0];
  useEffect(() => setChoice(undefined), [query]);

  useEffect(() => {
    if (!open || index) return;
    let active = true;
    void loadSearchIndex().then(module => { if (active) setIndex(module); }).catch(() => {});
    return () => { active = false; };
  }, [open, index, searching]);

  const stateFor = (result: SearchResult) => !result.href.startsWith("/projects/") ? undefined
    : pathname === "/work" ? { fromWork: true } : pathname === "/" ? { fromExplore: true } : undefined;
  const leave = () => { held.current = NONE; onQueryChange(""); onExpand(false); };
  /** The cross clears the words first. With none left, it puts the search away. */
  const clear = () => { if (!query) { leave(); return; } onQueryChange(""); input.current?.focus({ preventScroll: true }); };
  const button = useRef<HTMLButtonElement>(null);
  // The field takes the cursor as it opens, and hands it back to the icon as it folds.
  const wasExpanded = useRef(false);
  useEffect(() => {
    if (expanded) input.current?.focus({ preventScroll: true });
    else if (wasExpanded.current && open && (document.activeElement === document.body || document.activeElement?.closest(".sidebar-search"))) button.current?.focus({ preventScroll: true });
    wasExpanded.current = expanded;
  }, [expanded, open]);

  const openChosen = (event: FormEvent) => {
    event.preventDefault();
    if (!searching || empty || !chosen) return;
    leave();
    if (chosen.external) window.open(chosen.href, "_blank", "noopener,noreferrer");
    else navigate(chosen.href, { state: stateFor(chosen) });
  };
  const step = (event: KeyboardEvent) => {
    const by = event.key === "ArrowDown" ? 1 : event.key === "ArrowUp" ? -1 : 0;
    if (!by || !searching || !rows.length) return;
    event.preventDefault();
    const next = rows[(rows.indexOf(chosen) + by + rows.length) % rows.length];
    setChoice(next.id);
    document.getElementById(rowId(next.id))?.scrollIntoView?.({ block: "nearest" });
  };

  return <>
    <form className="sidebar-search sidebar-main-nav-item" role="search" data-expanded={expanded || undefined} onSubmit={openChosen}
      onBlur={event => { if (!query && !event.currentTarget.contains(event.relatedTarget)) onExpand(false); }}>
      <button ref={button} type="button" className="sidebar-search-icon sidebar-main-nav-item sidebar-destination py-1.5 text-foreground" aria-label="Search" aria-expanded={expanded} onClick={() => { if (expanded) input.current?.focus({ preventScroll: true }); else onExpand(true); }}>
        {/* Cropped to its own edges, so its height is the drawing's height. One path, so the grey does not double where the handle meets the ring. */}
        <span><svg viewBox="1.8 1.8 20.4 20.4" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" aria-hidden="true"><path d="M3 11a8 8 0 1 0 16 0a8 8 0 1 0-16 0M21 21l-4.34-4.34" /></svg></span>
      </button>
      <div className="sidebar-search-field" {...(!expanded ? { inert: "" } : {})}>
        {!query && <span aria-hidden="true">Search</span>}
        <input ref={input} value={query} onChange={event => onQueryChange(event.target.value)} onKeyDown={step} placeholder="Search"
          role="combobox" aria-expanded={searching && rows.length > 0} aria-controls="site-search-results" aria-autocomplete="list" aria-activedescendant={searching && chosen ? rowId(chosen.id) : undefined}
          aria-label="Search the site" autoComplete="off" autoCapitalize="none" spellCheck={false} enterKeyHint="search" />
        <button type="button" aria-label={query ? "Clear search" : "Close search"} onClick={clear}><X strokeWidth={1.75} aria-hidden="true" /></button>
      </div>
    </form>
    <div className={`sidebar-stage${searching ? " is-searching" : ""}`}>
      <SearchResults groups={shown.groups} close={shown.close} active={searching} ready={!waiting} chosen={chosen?.id} stateFor={stateFor} onSelect={leave} onChoose={setChoice}
        onIdea={idea => { onQueryChange(idea); input.current?.focus({ preventScroll: true }); }} />
      <div className="sidebar-menu" {...(searching ? { inert: "" } : {})}>{children}</div>
    </div>
  </>;
}
