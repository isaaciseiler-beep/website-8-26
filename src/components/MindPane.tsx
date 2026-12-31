import type { CSSProperties } from "react";
import { Cloud, Laptop } from "lucide-react";
import LabLogo from "@/components/LabLogo";
import { chooseHosted, chooseLocal, type Mind, useChatMind } from "@/lib/chatMind";

/** It isn't there until it is, so the number stops just short. */
const sofar = ({ progress }: Mind) => Math.min(99, Math.round(progress * 100));

/** Cloud or Local, on the site's own light and dark switch. Local sends nothing anywhere, which is what the tag says.
 * On the way there the dot is where the download is, and the lit word is always where the next message goes. */
export function MindSwitch({ onChoose }: { onChoose?: () => void }) {
  const { stage, offer, progress } = useChatMind();
  if (!offer) return null;
  const here = stage === "local", size = stage === "hosted" && !offer.saved && offer.size?.replace("about ", "");
  const pick = (local: boolean) => { if (local !== (stage !== "hosted")) { if (local) chooseLocal(); else chooseHosted(); } onChoose?.(); };
  return (
    <span className="mind-switch">
      <button type="button" className="mind-word" tabIndex={-1} aria-hidden="true" data-lit={!here || undefined} onClick={() => pick(false)}>Cloud</button>
      <button type="button" className="mind-flip" role="switch" aria-checked={stage !== "hosted"} data-stage={stage} style={{ "--at": progress } as CSSProperties} onClick={() => pick(stage === "hosted")}
        aria-label={`Run the AI on this computer${size ? `. Downloads ${size} once` : ""}`}><span /></button>
      <button type="button" className="mind-word" tabIndex={-1} aria-hidden="true" data-lit={here || undefined} title={size ? `Downloads ${size} once` : undefined} onClick={() => pick(true)}>Local</button>
      <small>Private</small>
    </span>
  );
}

/** The text pane, open: where the AI runs, and the logo of the lab whose AI is answering. */
export default function MindPane({ open }: { open: boolean }) {
  const { stage, offer } = useChatMind();
  if (!offer) return null;
  const here = stage === "local", google = offer.kind === "chrome";
  return (
    <div id="mind-pane" className="mind-pane" role="group" aria-label="Where the AI runs" aria-hidden={!open} data-open={open || undefined} {...(open ? {} : { inert: "" })}>
      <div><div className="mind-line">
        <MindSwitch />
        <div className="mind-labs">
          <span role="img" aria-label="Thinking Machines" aria-hidden={here} data-out={here || undefined}><LabLogo of="tml" /></span>
          <span role="img" aria-label={google ? "Google" : "Liquid AI"} aria-hidden={!here} data-out={!here || undefined}>{google ? <><LabLogo of="gemini" />Gemini</> : <><LabLogo of="liquid" /><LabLogo of="liquidName" /></>}</span>
        </div>
      </div></div>
    </div>
  );
}

/** Beside the mic: the cloud, or this computer. While it downloads, the cloud fills from its floor, with the number beside it, and the old chat window's pulse crosses it from left to right. */
export function MindButton({ shown, open, onPress }: { shown: boolean; open: boolean; onPress: () => void }) {
  const mind = useChatMind();
  const { stage, progress } = mind;
  const moving = stage === "starting", here = stage === "local", much = sofar(mind);
  return (
    <>
      <span className="mind-much" aria-hidden="true">{moving && `${much}%`}</span>
      {moving && <span className="sr-only" role="progressbar" aria-label="Moving to this computer" aria-valuemin={0} aria-valuemax={100} aria-valuenow={much} />}
      <button type="button" className="mind-button" data-stage={stage} data-shown={shown || undefined} aria-hidden={!shown} disabled={!shown} aria-expanded={open} aria-controls="mind-pane" onClick={onPress} style={{ "--at": progress } as CSSProperties}
        aria-label={`${here ? "The AI runs on this computer" : moving ? "The AI is moving to this computer" : "The AI runs in the cloud"}. Change`}>
        <span className="mind-cloud" aria-hidden="true"><Cloud size={18} strokeWidth={1.75} /><Cloud size={18} strokeWidth={1.75} fill="currentColor" /></span>
        <Laptop size={18} strokeWidth={1.75} aria-hidden="true" />
      </button>
    </>
  );
}
