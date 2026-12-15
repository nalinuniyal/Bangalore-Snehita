import { Car, Clock, Route } from "lucide-react";
import type { JourneyComparison, TrafficLevel } from "@snehita/shared";
import { ProvenanceBadge } from "./provenance";
import { Badge } from "./ui/primitives";
import { cn } from "@/lib/cn";

const LEVEL: Record<TrafficLevel, { label: string; tone: "success" | "warning" | "danger" | "neutral"; bar: string }> = {
  light: { label: "Light", tone: "success", bar: "bg-success" },
  moderate: { label: "Moderate", tone: "warning", bar: "bg-warning" },
  heavy: { label: "Heavy", tone: "danger", bar: "bg-danger" },
  severe: { label: "Severe", tone: "danger", bar: "bg-danger" },
  unknown: { label: "Unknown", tone: "neutral", bar: "bg-subtle" },
};

export function JourneyCard({ j, compact }: { j: JourneyComparison; compact?: boolean }) {
  const max = Math.max(...j.options.map((o) => o.durationMins ?? 0), 1);
  const fetched = new Date(j.fetchedAt).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" });
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="flex items-center gap-2 font-display font-semibold">
          <Car className="size-4 text-cyan" /> {j.origin.label} → {j.destination.label}
        </p>
        <div className="flex items-center gap-1.5">
          <ProvenanceBadge value={j.provenance} />
          <Badge title="How much to trust these numbers">Confidence: {j.confidence}</Badge>
        </div>
      </div>
      <div className="rounded-xl border border-purple/30 bg-purple-soft p-3">
        <p className="font-display text-lg font-semibold">{j.recommendation.headline}</p>
        <p className="text-sm text-muted">{j.recommendation.detail}</p>
      </div>
      <ul className="flex flex-col gap-2.5">
        {j.options.map((o) => {
          const best = o.key === j.recommendation.key;
          return (
            <li key={o.key} className={cn("rounded-xl border p-3", best ? "border-purple/50 shadow-glow" : "border-line")}>
              <div className="flex items-center justify-between gap-2 text-sm">
                <span className="flex items-center gap-2 font-medium">
                  <Clock className="size-3.5 text-subtle" /> {o.label}
                  {best && <Badge tone="purple">Recommended</Badge>}
                </span>
                <span className="font-display text-base font-semibold">{o.durationMins !== null ? `${o.durationMins} min` : "n/a"}</span>
              </div>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface-strong" aria-hidden>
                <div className={cn("h-full rounded-full", LEVEL[o.trafficLevel].bar)} style={{ width: `${((o.durationMins ?? 0) / max) * 100}%` }} />
              </div>
              {!compact && (
                <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-subtle">
                  <span>Traffic: {LEVEL[o.trafficLevel].label}</span>
                  {o.distanceKm !== null && <span>{o.distanceKm} km</span>}
                  {o.baseDurationMins !== null && <span>~{o.baseDurationMins} min without traffic</span>}
                  {o.routeSummary && <span>via {o.routeSummary}</span>}
                  <span>Departs {new Date(o.departureTime).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" })}</span>
                </div>
              )}
            </li>
          );
        })}
      </ul>
      {!compact && j.alternatives.length > 0 && (
        <div>
          <p className="mb-1.5 flex items-center gap-1.5 text-sm font-medium">
            <Route className="size-4 text-cyan" /> Alternative routes (leaving now)
          </p>
          <ul className="flex flex-col gap-1.5 text-sm">
            {j.alternatives.map((a, i) => (
              <li key={i} className="flex justify-between rounded-lg border border-line px-3 py-2">
                <span>via {a.summary}</span>
                <span className="text-muted">
                  {a.durationMins ?? "?"} min{a.distanceKm ? ` · ${a.distanceKm} km` : ""}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
      <div className="text-xs text-subtle">
        <p>
          Source: {j.provider} · fetched {fetched} IST
        </p>
        {!compact && (
          <ul className="mt-1 list-inside list-disc">
            {j.notes.map((n) => (
              <li key={n}>{n}</li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
