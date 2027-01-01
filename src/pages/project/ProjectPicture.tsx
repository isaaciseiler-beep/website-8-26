import { type ReactNode, useState } from "react";
import { showStoredPhoto, sizedPhoto } from "@/lib/photoSize";

/** Every picture on a project page fills the column at one shape, unless it says otherwise. `atOnce` is for one the visitor already sees. */
export function ProjectPicture({ src, alt, natural, width, height, eager, atOnce, focus, credit }: { src: string; alt: string; natural?: boolean; width?: number; height?: number; eager?: boolean; atOnce?: boolean; focus?: string; credit?: ReactNode }) {
  const [missing, setMissing] = useState(false);
  if (missing) return null;
  return (
    <figure className="project-picture">
      <div className={atOnce ? undefined : "loading-frame"} data-natural={natural || undefined}>
        <img src={sizedPhoto(src, "card")} alt={alt} {...(natural ? { width, height } : {})} loading={eager ? "eager" : "lazy"} decoding={atOnce ? "sync" : "async"} style={{ objectPosition: focus }} {...(eager ? { fetchpriority: "high" } : {})} onError={event => { if (event.currentTarget.getAttribute("src") !== src) showStoredPhoto(event.currentTarget, src); else if (!eager) setMissing(true); }} />
      </div>
      {credit && <figcaption>{credit}</figcaption>}
    </figure>
  );
}
