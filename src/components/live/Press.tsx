import { useState, type CSSProperties } from "react";
import { ChevronRight } from "lucide-react";
import NewsOutlet from "@/components/NewsOutlet";
import type { LiveProps } from "@/lib/live";

/** Each logo's height here in pixels, and how far down it sits. The letters match in height and share a middle line; the heaviest are a touch smaller. */
const SIZES: Record<string, [number, number?]> = {
  Reuters: [33], "The New York Times": [27], "Bloomberg Law": [23, 2.5], "FOX 17": [17],
  Axios: [16], "The Washington Post": [25], CNN: [19], "The Dispatch": [27],
};

/** Newsrooms in large type. The lit one and its story, under them, are the two bright things. A mouse lights one and clicks to open it; a finger lights it first. */
export const press = (links: { label: string; href: string }[]) => {
  const stories = links.map(({ label, href }) => ({ outlet: label.slice(0, label.indexOf(": ")), title: label.slice(label.indexOf(": ") + 2), href }));
  return function Press({ old }: LiveProps) {
    const [at, setAt] = useState(0);
    return (
      <div className="live-press" data-old={old || undefined}>
        <div className="live-press-names" role="group" aria-label="Newsrooms">
          {stories.map(({ outlet, title, href }, index) => {
            const [tall = 30, drop = 0] = SIZES[outlet] ?? [];
            return (
              <a key={outlet} href={href} target="_blank" rel="noopener noreferrer" data-on={index === at || undefined} style={{ "--outlet-tall": `${tall}px`, "--outlet-drop": `${drop}px` } as CSSProperties}
                onPointerEnter={event => { if (event.pointerType === "mouse") setAt(index); }}
                onFocus={event => { if (event.currentTarget.matches(":focus-visible")) setAt(index); }}
                onClick={event => { if (index !== at) { event.preventDefault(); setAt(index); } }}>
                <NewsOutlet name={outlet} /><span className="sr-only">: {title} (opens in a new tab)</span>
              </a>
            );
          })}
        </div>
        {/* Every story holds its place, so a longer one never moves what is below. The logos already say all this to a screen reader. */}
        <div className="live-press-story" aria-hidden="true">{stories.map(({ title, href }, index) => {
          // The chevron never lands on a line by itself.
          const last = title.lastIndexOf(" ") + 1;
          return <a key={href} href={href} target="_blank" rel="noopener noreferrer" tabIndex={-1} data-on={index === at || undefined}>{title.slice(0, last)}<span>{title.slice(last)}<ChevronRight size={14} strokeWidth={2.1} /></span></a>;
        })}</div>
      </div>
    );
  };
};
