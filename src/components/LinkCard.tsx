import { useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";
import type { LinkPreview } from "@/lib/chatClient";
import { showStoredPhoto, sizedPhoto } from "@/lib/photoSize";

/** A page to read next: a small picture and its title. An arrow marks one that leaves the site. */
export default function LinkCard({ card }: { card: LinkPreview }) {
  const { url, title, image } = card;
  const [missing, setMissing] = useState(false);
  const [shown, setShown] = useState(false);
  const here = url.startsWith("/");
  const inside = (
    <>
      {image && !missing && (
        <span className="ask-card-picture">
          <img src={sizedPhoto(image, "note")} alt="" decoding="async" draggable={false} data-shown={shown || undefined}
            onLoad={() => setShown(true)}
            onError={event => { if (event.currentTarget.src === new URL(image, window.location.href).href) setMissing(true); else showStoredPhoto(event.currentTarget, image); }} />
        </span>
      )}
      <span className="ask-card-title">{title}{!here && <ArrowUpRight strokeWidth={1.5} aria-hidden="true" />}</span>
    </>
  );
  // Pages on this site open here. Anything else gets its own tab.
  return here ? <Link className="ask-card" to={url}>{inside}</Link>
    : <a className="ask-card" href={url} target="_blank" rel="noopener noreferrer">{inside}<span className="sr-only"> (opens in a new tab)</span></a>;
}
