"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowDownUp, Bike, Car, Loader2 } from "lucide-react";
import type { JourneyComparison } from "@snehita/shared";
import { JourneyCard } from "./journey-card";
import { LazyMap } from "./map-view-lazy";
import { Button, Card, Chip, EmptyState, Skeleton } from "./ui/primitives";
import { decodePolyline } from "@/lib/polyline";
import { useUserLocation } from "@/hooks/use-location";
import { track } from "./analytics";

export interface LocOption {
  value: string; // "nb:slug" | "place:slug"
  label: string;
  group: "Neighbourhoods" | "Places";
}

const toBody = (v: string) => (v.startsWith("place:") ? { placeSlug: v.slice(6) } : { neighbourhood: v.slice(3) });

export function TrafficPlanner({ options, initialFrom, initialTo }: { options: LocOption[]; initialFrom?: string; initialTo?: string }) {
  const { loc } = useUserLocation();
  const [from, setFrom] = useState(initialFrom ?? "");
  const [to, setTo] = useState(initialTo ?? "nb:indiranagar");
  const [mode, setMode] = useState<"DRIVE" | "TWO_WHEELER">("DRIVE");
  const [result, setResult] = useState<JourneyComparison | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!initialFrom && !from) setFrom(`nb:${loc.neighbourhood}`);
  }, [initialFrom, from, loc.neighbourhood]);

  const run = useCallback(
    async (f = from, t = to, m = mode) => {
      if (!f || !t) return;
      if (f === t) return setError("Start and destination are the same.");
      setLoading(true);
      setError(null);
      track("traffic_compare", { mode: m });
      try {
        const res = await fetch("/api/traffic", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ origin: toBody(f), destination: toBody(t), travelMode: m }) });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error ?? "Couldn't compare routes.");
        setResult(data);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Couldn't compare routes.");
      } finally {
        setLoading(false);
      }
    },
    [from, to, mode],
  );

  // Auto-run when arriving with both ends set (e.g. from a place page or the home widget).
  useEffect(() => {
    if (initialTo && (initialFrom || from) && !result && !loading) run(initialFrom ?? from, initialTo, mode);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [from]);

  const route = useMemo(() => {
    const opt = result?.options.find((o) => o.key === (result.recommendation.key ?? "now")) ?? result?.options[0];
    return opt?.polyline ? decodePolyline(opt.polyline) : undefined;
  }, [result]);

  const select = (value: string, set: (v: string) => void, label: string) => (
    <label className="flex flex-1 flex-col gap-1 text-sm">
      <span className="text-xs font-medium text-subtle">{label}</span>
      <select value={value} onChange={(e) => set(e.target.value)} className="focus-ring w-full rounded-xl border border-line bg-surface px-3 py-2.5 text-fg">
        {(["Neighbourhoods", "Places"] as const).map((g) => (
          <optgroup key={g} label={g} className="bg-elev">
            {options
              .filter((o) => o.group === g)
              .map((o) => (
                <option key={o.value} value={o.value} className="bg-elev">
                  {o.label}
                </option>
              ))}
          </optgroup>
        ))}
      </select>
    </label>
  );

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_1.1fr]">
      <div className="flex flex-col gap-4">
        <Card className="flex flex-col gap-4 p-5">
          <div className="flex items-end gap-2">
            {select(from, setFrom, "From")}
            <button
              type="button"
              onClick={() => {
                setFrom(to);
                setTo(from);
              }}
              aria-label="Swap start and destination"
              className="focus-ring mb-1 grid size-10 shrink-0 place-items-center rounded-xl border border-line text-muted hover:text-fg"
            >
              <ArrowDownUp className="size-4" />
            </button>
            {select(to, setTo, "To")}
          </div>
          <div className="flex gap-2">
            <Chip active={mode === "DRIVE"} onClick={() => setMode("DRIVE")}>
              <Car className="size-4" /> Car / cab
            </Chip>
            <Chip active={mode === "TWO_WHEELER"} onClick={() => setMode("TWO_WHEELER")}>
              <Bike className="size-4" /> Two-wheeler
            </Chip>
          </div>
          <Button onClick={() => run()} disabled={loading}>
            {loading ? <Loader2 className="size-4 animate-spin" /> : <Car className="size-4" />} Compare leave now, +30, +60 min
          </Button>
          {error && (
            <p role="alert" className="text-sm text-danger">
              {error}
            </p>
          )}
        </Card>
        {loading && !result ? (
          <Skeleton className="h-80" />
        ) : result ? (
          <Card className="p-5">
            <JourneyCard j={result} />
          </Card>
        ) : (
          <EmptyState icon="🚦" title="Pick a start and destination" body="We'll compare leaving now with leaving in 30 and 60 minutes, and tell you honestly how reliable the numbers are." />
        )}
      </div>
      <div className="flex flex-col gap-3">
        <LazyMap
          className="h-[360px] lg:h-[520px]"
          points={result ? [{ name: result.origin.label, lat: result.origin.lat, lng: result.origin.lng, subtitle: "Start" }, { name: result.destination.label, lat: result.destination.lat, lng: result.destination.lng, subtitle: "Destination", highlight: true }] : []}
          polyline={route}
        />
        {result && !route && <p className="text-xs text-subtle">Route line shows when live routing (Google Routes API) is connected.</p>}
        <Card className="p-4 text-xs text-muted">
          <p className="mb-1 font-semibold text-fg">About these numbers</p>
          <p>
            With Google Routes connected, “Leave now” reflects current traffic, and +30/+60 use Google&apos;s predictions from historical patterns. Without it, we show a rough estimate based
            on distance and typical peak hours, clearly labelled. We never claim to predict exact traffic. Road closures appear only when verified.
          </p>
        </Card>
      </div>
    </div>
  );
}
