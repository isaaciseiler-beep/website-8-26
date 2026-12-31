import type { LiveProps } from "@/lib/live";
import { projectItems } from "@/lib/siteContent";

const stats = projectItems.find(({ id }) => id === "congressional-office-setup-100-day-report")!.sections.flatMap(section => section.stats ?? []);

/** The numbers from the 100 Day Report, set large. */
export default function Figures({ old }: LiveProps) {
  return <dl className="live-figures" data-old={old || undefined}>{stats.map(({ value, label }) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>;
}
