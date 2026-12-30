import { type CSSProperties, type FormEvent, type ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { ArrowUpRight, Search, X } from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import type { SearchGroup, SearchResult } from "@/lib/searchIndex";
import { warmRoute } from "@/lib/routePreload";

type SearchIndexModule = typeof import("@/lib/searchIndex");

/** The first of the menu's lines to unfold. */
const LEAF = { "--leaf": 0 } as CSSProperties;
const NO_GROUPS: SearchGroup[] = [];
let searchIndexPromise: Promise<SearchIndexModule> | null = null;
const loadSearchIndex = () => {
  searchIndexPromise ??= import("@/lib/searchIndex").catch(error => { searchIndexPromise = null; throw error; });
  return searchIndexPromise;
};

const ResultRow = ({ result, state, onSelect }: { result: SearchResult; state?: object; onSelect: () => void }) => {
  const warm = () => { if (!result.external) void warmRoute(result.href); };
  return result.external
    ? <a className="site-search-result" href={result.href} target="_blank" rel="noopener noreferrer" onClick={onSelect}>
        <span>{result.title}</span><ArrowUpRight size={14} strokeWidth={1.5} aria-label="External link" />
      </a>
    : <Link className="site-search-result" to={result.href} state={state} onClick={onSelect} onPointerEnter={warm} onFocus={warm}><span>{result.title}</span></Link>;
};

interface SearchResultsProps {
  groups: SearchGroup[];
  active: boolean;
  ready: boolean;
  stateFor?: (result: SearchResult) => object | undefined;
  onSelect: () => void;
}

export const SearchResults = ({ groups, active, ready, stateFor, onSelect }: SearchResultsProps) => {
  const count = groups.reduce((total, group) => total + group.results.length, 0);
  const announcement = !active ? ""
    : !ready ? "Searching…"
    : count ? `${count} ${count === 1 ? "result" : "results"} available.`
    : "No matches. Try a project, topic, or location.";

  return <>
    <p className="sr-only" role="status" aria-atomic="true">{announcement}</p>
    <div className="sidebar-results" role="region" aria-label="Search results" {...(!active ? { inert: "" } : {})}>
      {!ready ? null : count ? groups.filter(group => group.results.length).map(group => (
        <section key={group.category}>
          <p className="site-search-category">{group.label}</p>
          {group.results.map(result => <ResultRow key={result.id} result={result} state={stateFor?.(result)} onSelect={onSelect} />)}
        </section>
      )) : <div className="site-search-state"><p>No matches</p><p>Try a project, topic, or location.</p></div>}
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
  const shown = searching ? query : lastQuery.current;
  const groups = useMemo(() => index && shown ? index.searchSite(shown, 5) : NO_GROUPS, [index, shown]);

  useEffect(() => {
    if (!open || index) return;
    let active = true;
    void loadSearchIndex().then(module => { if (active) setIndex(module); }).catch(() => {});
    return () => { active = false; };
  }, [open, index, searching]);

  const stateFor = (result: SearchResult) => !result.href.startsWith("/projects/") ? undefined
    : pathname === "/work" ? { fromWork: true } : pathname === "/" ? { fromExplore: true } : undefined;
  const clear = () => { onQueryChange(""); onExpand(false); };
  const button = useRef<HTMLButtonElement>(null);
  // The field takes the cursor as it opens, and hands it back to the icon as it folds.
  const wasExpanded = useRef(false);
  useEffect(() => {
    if (expanded) input.current?.focus({ preventScroll: true });
    else if (wasExpanded.current && open && (document.activeElement === document.body || document.activeElement?.closest(".sidebar-search"))) button.current?.focus({ preventScroll: true });
    wasExpanded.current = expanded;
  }, [expanded, open]);

  const openFirst = (event: FormEvent) => {
    event.preventDefault();
    const first = searching ? groups.find(group => group.results.length)?.results[0] : undefined;
    if (!first) return;
    clear();
    if (first.external) window.open(first.href, "_blank", "noopener,noreferrer");
    else navigate(first.href, { state: stateFor(first) });
  };

  return <>
    <form className="sidebar-search menu-leaf" style={LEAF} role="search" data-expanded={expanded || undefined} onSubmit={openFirst}
      onBlur={event => { if (!query && !event.currentTarget.contains(event.relatedTarget)) onExpand(false); }}>
      <button ref={button} type="button" className="sidebar-search-icon" aria-label="Search" aria-expanded={expanded} onClick={() => { if (expanded) input.current?.focus({ preventScroll: true }); else onExpand(true); }}>
        <span><Search viewBox="2 2 20 20" strokeWidth={2} aria-hidden="true" /></span>
      </button>
      <div className="sidebar-search-field" {...(!expanded ? { inert: "" } : {})}>
        <input ref={input} value={query} onChange={event => onQueryChange(event.target.value)} placeholder="Search"
          aria-label="Search the site" autoComplete="off" enterKeyHint="search" />
        <button type="button" aria-label="Close search" onClick={clear}><X strokeWidth={1.5} aria-hidden="true" /></button>
      </div>
    </form>
    <div className={`sidebar-stage${searching ? " is-searching" : ""}`}>
      <SearchResults groups={groups} active={searching} ready={Boolean(index)} stateFor={stateFor} onSelect={clear} />
      <div className="sidebar-menu" {...(searching ? { inert: "" } : {})}>{children}</div>
    </div>
  </>;
}
