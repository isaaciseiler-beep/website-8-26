import { useState } from "react";
import { Link } from "react-router-dom";
import type { LinkPreview } from "@/lib/chatClient";
import { showStoredPhoto, sizedPhoto } from "@/lib/photoSize";

/** A page to read next, the way Messages shows a link: a picture with its title underneath. */
export default function LinkCard({ card }: { card: LinkPreview }) {
  const { url, title, image } = card;
  const [missing, setMissing] = useState(false);
  const [shown, setShown] = useState(false);
  const inside = (
    <>
      {image && (
        <span className="ask-card-picture" data-missing={missing || undefined}><span className="loading-frame">
          <img src={sizedPhoto(image, "note")} alt="" decoding="async" draggable={false} data-shown={shown || undefined}
            onLoad={() => setShown(true)}
            onError={event => { if (event.currentTarget.src === new URL(image, window.location.href).href) setMissing(true); else showStoredPhoto(event.currentTarget, image); }} />
        </span></span>
      )}
      <span className="ask-card-title">{title}</span>
    </>
  );
  // Pages on this site open here. A file, or anywhere else, gets its own tab.
  return url.startsWith("/") && !url.endsWith(".md") ? <Link className="ask-card" draggable={false} to={url}>{inside}</Link>
    : <a className="ask-card" draggable={false} href={url} target="_blank" rel="noopener noreferrer">{inside}<span className="sr-only"> (opens in a new tab)</span></a>;
}
