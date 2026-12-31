import { type CSSProperties, useEffect } from "react";
import { Bell, BellOff, BellRing } from "lucide-react";
import { chooseHosted, chooseLocal, lookForLocal, notifyWhenReady, startLocal, useChatMind } from "@/lib/chatMind";
import { localPossible } from "@/lib/localPossible";

/** Where the AI lives. The dot is the AI: it sits in the cloud, travels as the download comes in, and arrives on this computer.
 * It isn't there at all when this computer can't run a model. */
export default function MindLine() {
  const { stage, offer, looked, progress, failed, fresh, notify } = useChatMind();
  useEffect(() => { void lookForLocal(); }, []);
  // Its place is kept while the computer is looked at, so nothing over the box moves when it comes.
  if (!offer) return !looked && localPossible() ? <div className="ask-mind" data-looking="" aria-hidden="true" /> : null;
  const here = stage === "local";
  const moving = stage === "starting";
  const at = here ? 1 : moving ? Math.min(.96, progress) : 0;
  const says = stage === "asking" ? `${offer.size?.replace("about ", "")} download`
    : failed ? "Couldn’t move. Still in the cloud."
    : here && fresh ? "It’s here. New messages stay here." : "";
  const [bell, Ring] = notify === "on" ? ["You’ll get a notification", BellRing] as const : notify === "blocked" ? ["Notifications are off", BellOff] as const : ["Notify me when it’s here", Bell] as const;
  return (
    <div className="ask-mind" role="group" aria-label="Where the AI runs">
      <div className="ask-mind-way" data-moving={moving || undefined}>
        <button type="button" aria-pressed={!here} onClick={chooseHosted}>Cloud</button>
        <span className="ask-mind-track" style={{ "--at": at } as CSSProperties} {...(moving ? { role: "progressbar", "aria-label": "Moving to this computer", "aria-valuemin": 0, "aria-valuemax": 100, "aria-valuenow": Math.round(progress * 100) } : { "aria-hidden": true })}><i /></span>
        <button type="button" aria-pressed={here} onClick={chooseLocal}>This computer</button>
      </div>
      {/* The size and the button stay together. Without room beside the switch they go over it, so the switch never moves under a click. */}
      <div className="ask-mind-words">
        {says && <p key={says}>{says}</p>}
        {stage === "asking" && <button type="button" aria-label={`Move the AI here. Downloads ${offer.name}, ${offer.size}, once. New messages then stay on this computer.`} onClick={() => void startLocal()}>Move it here</button>}
        {moving && offer.size && !offer.saved && typeof Notification !== "undefined" && <button type="button" className="ask-mind-bell" aria-label={bell} title={bell} disabled={Boolean(notify)} onClick={() => void notifyWhenReady()}><Ring size={14} strokeWidth={1.75} aria-hidden="true" /></button>}
      </div>
      <span className="sr-only" role="status">{here ? "The AI now runs on this computer, and new messages stay on it." : moving ? `${offer.saved ? "Moving" : "Downloading"}. The cloud answers until it’s here.` : failed ? "The AI couldn’t run on this computer." : ""}</span>
    </div>
  );
}
