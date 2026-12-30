import { useEffect, useRef, type MouseEvent } from 'react';
import type { Entry } from './entries';

/** Every page in the file, with the parts of the one being read. */
export function Outline({ pages, line, onGo }: { pages: Entry[]; line: number | null; onGo: (entry: Entry) => void }) {
  const last = <T extends Entry>(list: T[]) => list.filter(entry => line !== null && entry.index <= line).pop();
  const page = last(pages);
  const part = page && last(page.parts);
  const root = useRef<HTMLElement>(null);
  // In a short window the list scrolls by itself, keeping the current part in view. It waits for the parts to finish opening.
  useEffect(() => {
    const timer = setTimeout(() => {
      const list = root.current;
      const current = [...list?.querySelectorAll<HTMLElement>('[aria-current]') ?? []].pop();
      if (!list || !current || list.scrollHeight <= list.clientHeight) return;
      const top = current.getBoundingClientRect().top - list.getBoundingClientRect().top;
      if (top < 0 || top + current.offsetHeight > list.clientHeight) list.scrollTo({ top: list.scrollTop + top - list.clientHeight / 2, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    }, 440);
    return () => clearTimeout(timer);
  }, [page, part]);
  const go = (entry: Entry) => (event: MouseEvent) => { if (event.metaKey || event.ctrlKey) return; event.preventDefault(); onGo(entry); };
  return (
    <nav ref={root} className="file-outline" aria-label="Contents">
      <ol>
        {pages.map(entry => (
          <li key={entry.id}>
            <a href={`#${entry.id}`} title={entry.name} aria-current={entry === page ? 'location' : undefined} onClick={go(entry)}>{entry.name}</a>
            {entry.parts.length > 0 && <div className="file-parts" data-open={entry === page || undefined} {...(entry === page ? {} : { inert: '' })}><ol>
              {entry.parts.map(each => <li key={each.id}><a href={`#${each.id}`} aria-current={each === part ? 'location' : undefined} onClick={go(each)}>{each.name}</a></li>)}
            </ol></div>}
          </li>
        ))}
      </ol>
    </nav>
  );
}
