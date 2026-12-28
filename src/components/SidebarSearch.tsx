import { type FormEvent, type ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { ArrowUpRight, Search, X } from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import type { SearchGroup, SearchResult } from "@/lib/searchIndex";
import { warmRoute } from "@/lib/routePreload";

type SearchIndexModule = typeof import("@/lib/searchIndex");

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
  children: ReactNode;
}

/** Search lives inside the menu. Typing replaces the menu below it with results. */
export default function SidebarSearch({ query, onQueryChange, open, children }: SidebarSearchProps) {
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
  const clear = () => onQueryChange("");

  const openFirst = (event: FormEvent) => {
    event.preventDefault();
    const first = searching ? groups.find(group => group.results.length)?.results[0] : undefined;
    if (!first) return;
    clear();
    if (first.external) window.open(first.href, "_blank", "noopener,noreferrer");
    else navigate(first.href, { state: stateFor(first) });
  };

  return <>
    <form className="sidebar-search" role="search" onSubmit={openFirst}>
      <Search size={14} strokeWidth={1.65} aria-hidden="true" />
      <input ref={input} value={query} onChange={event => onQueryChange(event.target.value)} placeholder="Search"
        aria-label="Search the site" autoComplete="off" enterKeyHint="search" />
      {query && <button type="button" aria-label="Clear search" onClick={() => { clear(); input.current?.focus({ preventScroll: true }); }}>
        <X size={14} strokeWidth={1.65} />
      </button>}
    </form>
    <div className={`sidebar-stage${searching ? " is-searching" : ""}`}>
      <SearchResults groups={groups} active={searching} ready={Boolean(index)} stateFor={stateFor} onSelect={clear} />
      <div className="sidebar-menu" {...(searching ? { inert: "" } : {})}>{children}</div>
    </div>
  </>;
}
