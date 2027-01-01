import { useState } from "react";
import { ChevronRight } from "lucide-react";
import NewsOutlet from "@/components/NewsOutlet";
import type { LiveProps } from "@/lib/live";

/** Newsrooms in large type. The lit one has its story under them, to open. */
export const press = (links: { label: string; href: string }[]) => {
  const stories = links.map(({ label, href }) => ({ outlet: label.slice(0, label.indexOf(": ")), title: label.slice(label.indexOf(": ") + 2), href }));
  return function Press({ old }: LiveProps) {
    const [at, setAt] = useState(0);
    const { title, href } = stories[at];
    // The chevron never lands on a line by itself.
    const last = title.lastIndexOf(" ") + 1;
    return (
      <div className="live-press" data-old={old || undefined}>
        <div role="group" aria-label="Newsrooms">
          {stories.map(({ outlet }, index) => <button key={outlet} type="button" aria-pressed={index === at} onClick={() => setAt(index)} onPointerEnter={event => { if (event.pointerType === "mouse") setAt(index); }}><NewsOutlet name={outlet} /></button>)}
        </div>
        <a key={href} href={href} target="_blank" rel="noopener noreferrer">{title.slice(0, last)}<span>{title.slice(last)}<ChevronRight size={14} strokeWidth={2.1} aria-hidden="true" /></span><span className="sr-only"> (opens in a new tab)</span></a>
      </div>
    );
  };
};
