import { useState } from "react";
import type { LiveProps } from "@/lib/live";
import { showStoredPhoto, sizedPhoto } from "@/lib/photoSize";
import { projectItems } from "@/lib/siteContent";
import Switch from "./Switch";

/** The first picture of a part of the project's page. A film has its still. */
const pictureOf = (heading: string) => {
  const [media] = projectItems.find(({ id }) => id === "openai-product-testing-and-feedback")!.sections.find(section => section.heading === heading)!.media!;
  return media.type === "gallery" ? media.images[0].src : media.type === "video" ? media.poster! : media.type === "image" ? media.src : "";
};
const PRODUCTS = [
  { name: "Study Mode", push: "He wanted its questions to lead somewhere." },
  { name: "Pulse", square: true, push: "He asked for clearer sources." },
  { name: "Atlas", push: "He wanted more control over the model." },
  { name: "Group Chats", push: "He wanted to set how much it talks." },
].map(product => ({ ...product, picture: pictureOf(product.name) }));

/** Each product and the one thing Isaac asked of it. Tapping the picture goes on to the next. */
export default function Products({ old }: LiveProps) {
  const [at, setAt] = useState(0);
  return (
    <div className="live-products" data-old={old || undefined}>
      <button type="button" className="loading-frame" aria-label={`${PRODUCTS[at].name}. Next product`} onClick={() => setAt((at + 1) % PRODUCTS.length)}>
        {/* A square picture shows whole, over a soft copy of itself. */}
        {PRODUCTS.flatMap(({ name, picture, ...product }, index) => ("square" in product ? ["soft", "whole"] : ["full"]).map(fit => <img key={name + fit} src={sizedPhoto(picture, "note")} alt="" draggable={false} decoding="async" data-fit={fit} data-on={index === at || undefined} onError={event => showStoredPhoto(event.currentTarget, picture)} />))}
      </button>
      <p className="live-line" role="status"><span>{PRODUCTS[at].push}</span></p>
      <Switch names={PRODUCTS.map(({ name }) => name.split(" ")[0])} at={at} onPick={setAt} />
    </div>
  );
}
