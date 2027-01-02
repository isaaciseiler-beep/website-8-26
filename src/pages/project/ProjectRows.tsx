import { useState } from "react";
import ChevronDown from "lucide-react/dist/esm/icons/chevron-down.js";
import { closeLine } from "@/lib/closeLine";
import type { ProjectSection } from "@/lib/siteContent";

const FIRST = 8;

/** Named rows, each opening to its text. A long list starts short. */
export default function ProjectRows({ items }: { items: NonNullable<ProjectSection["rows"]>["items"] }) {
  const [open, setOpen] = useState<string | null>(null);
  const [all, setAll] = useState(false);
  return (
    <div className="project-rows">
      {(all ? items : items.slice(0, FIRST)).map(({ name, note, text }) => (
        <div key={name}>
          <button type="button" aria-expanded={open === name} onClick={() => setOpen(open === name ? null : name)}><span>{name}</span><span>{note}</span><ChevronDown aria-hidden="true" /></button>
          {open === name && <p>{closeLine(text)}</p>}
        </div>
      ))}
      {items.length > FIRST && <button type="button" className="project-rows-more" aria-expanded={all} onClick={() => setAll(value => !value)}>{all ? "Show fewer" : `Show all ${items.length}`}</button>}
    </div>
  );
}
