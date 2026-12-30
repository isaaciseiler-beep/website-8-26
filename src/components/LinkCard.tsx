import { useState } from "react";
import { Link } from "react-router-dom";
import type { LinkPreview } from "@/lib/chatClient";
import { showStoredPhoto, sizedPhoto } from "@/lib/photoSize";

/** A link the way Messages shows one: its picture, its title, and where it goes. */
export default function LinkCard({ card }: { card: LinkPreview }) {
  const { url, title, site, image } = card;
  const [missing, setMissing] = useState(false);
  const [shown, setShown] = useState(false);
  const inside = (
    <>
      {image && !missing && (
        <span className="ask-card-picture">
          <img src={sizedPhoto(image, "note")} alt="" decoding="async" draggable={false} data-shown={shown || undefined}
            onLoad={() => setShown(true)}
            onError={event => { if (event.currentTarget.src === new URL(image, window.location.href).href) setMissing(true); else showStoredPhoto(event.currentTarget, image); }} />
        </span>
      )}
      <span className="ask-card-words"><b>{title}</b><span>{site}</span></span>
    </>
  );
  // Pages on this site open here. Anything else gets its own tab.
  return url.startsWith("/") ? <Link className="ask-card" to={url}>{inside}</Link>
    : <a className="ask-card" href={url} target="_blank" rel="noopener noreferrer">{inside}<span className="sr-only"> (opens in a new tab)</span></a>;
}
