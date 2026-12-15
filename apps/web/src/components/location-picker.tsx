"use client";
import { LocateFixed, MapPin } from "lucide-react";
import { NEIGHBOURHOODS } from "@snehita/shared";
import { useUserLocation } from "@/hooks/use-location";

export function LocationPicker() {
  const { loc, setNeighbourhood, locate, locating, error } = useUserLocation();
  return (
    <div className="flex flex-col gap-1">
      <div className="flex flex-wrap items-center gap-2">
        <label className="glass flex items-center gap-2 rounded-full py-1.5 pl-3 pr-2 text-sm">
          <MapPin className="size-4 text-cyan" aria-hidden />
          <span className="sr-only">Your area</span>
          <select value={loc.neighbourhood} onChange={(e) => setNeighbourhood(e.target.value)} className="focus-ring cursor-pointer rounded bg-transparent pr-1 font-medium text-fg outline-none">
            {NEIGHBOURHOODS.map((n) => (
              <option key={n.slug} value={n.slug} className="bg-elev text-fg">
                {n.name}
              </option>
            ))}
          </select>
        </label>
        <button onClick={locate} disabled={locating} className="focus-ring inline-flex items-center gap-1.5 rounded-full border border-line px-3 py-1.5 text-xs text-muted hover:text-fg">
          <LocateFixed className={locating ? "size-3.5 animate-spin" : "size-3.5"} /> {loc.source === "gps" ? "Using your location" : locating ? "Locating…" : "Use my location"}
        </button>
      </div>
      {error && <p className="text-xs text-warning">{error}</p>}
    </div>
  );
}
