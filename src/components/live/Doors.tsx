import type { LiveProps } from "@/lib/live";
import type { Ready } from "@/lib/aboutTalk";

export interface Door { name: string; image: string; focus?: string; ready: () => Ready }

/** Pictures to tap. Each one asks its own question. */
export const doors = (all: Door[]) => function Doors({ onAsk }: LiveProps) {
  return (
    <div className="live-doors">
      {all.map(({ name, image, focus, ready }) => (
        <button key={name} type="button" onClick={event => onAsk(ready(), event.currentTarget.querySelector<HTMLElement>("[data-name]")!)}>
          <span className="loading-frame"><img src={image} alt="" draggable={false} style={{ objectPosition: focus }} /></span><span data-name="">{name}</span>
        </button>
      ))}
    </div>
  );
};
