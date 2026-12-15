import type { Provenance, VerificationStatus } from "@snehita/shared";
import { Badge } from "./ui/primitives";

const MAP: Record<Provenance, { label: string; tone: "success" | "cyan" | "purple" | "warning" | "neutral" | "danger"; title: string }> = {
  live: { label: "Live", tone: "success", title: "Fetched live from a data provider just now" },
  verified: { label: "Verified", tone: "cyan", title: "Checked by our team against an official source" },
  community: { label: "Community", tone: "purple", title: "Shared by the community, not yet verified" },
  estimated: { label: "Estimate", tone: "warning", title: "A rough estimate, not live data" },
  historical: { label: "Historical", tone: "neutral", title: "Predicted from historical patterns" },
  demo: { label: "Demo data", tone: "warning", title: "Development demo data. Not verified; check before relying on it" },
  unavailable: { label: "Unavailable", tone: "danger", title: "No data source available" },
};

export function ProvenanceBadge({ value, className }: { value: Provenance; className?: string }) {
  const m = MAP[value];
  return (
    <Badge tone={m.tone} title={m.title} className={className}>
      <span className="size-1.5 rounded-full bg-current" aria-hidden />
      {m.label}
    </Badge>
  );
}

const STATUS: Record<VerificationStatus, { label: string; tone: "neutral" | "purple" | "cyan" | "success" | "warning" | "danger" }> = {
  draft: { label: "Draft", tone: "neutral" },
  review: { label: "In review", tone: "purple" },
  verified: { label: "Verified", tone: "cyan" },
  published: { label: "Published", tone: "success" },
  needs_refresh: { label: "Needs refresh", tone: "warning" },
  expired: { label: "Expired", tone: "danger" },
};

export function StatusBadge({ value }: { value: VerificationStatus }) {
  const s = STATUS[value];
  return <Badge tone={s.tone}>{s.label}</Badge>;
}

export function DemoNotice({ compact }: { compact?: boolean }) {
  return (
    <div className="rounded-xl border border-warning/30 bg-warning/10 px-3 py-2 text-xs text-warning">
      {compact ? "Demo data, not yet verified." : "This is demo data describing a real place from public knowledge. It hasn't been verified yet: hours, menu and details may be out of date."}
    </div>
  );
}
