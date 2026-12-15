"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowRight, Car } from "lucide-react";
import { NEIGHBOURHOODS } from "@snehita/shared";
import { Card } from "./ui/primitives";
import { useUserLocation } from "@/hooks/use-location";

export function TrafficQuick() {
  const router = useRouter();
  const { loc } = useUserLocation();
  const [to, setTo] = useState("mg-road");
  const sel = "focus-ring w-full rounded-lg border border-line bg-surface px-2 py-2 text-sm text-fg";
  return (
    <Card className="flex h-full flex-col gap-3 p-4">
      <div className="flex items-center justify-between">
        <p className="text-xs font-semibold uppercase tracking-wider text-subtle">When should I leave?</p>
        <Car className="size-4 text-cyan" />
      </div>
      <form
        className="flex flex-col gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          const from = (new FormData(e.currentTarget).get("from") as string) || loc.neighbourhood;
          router.push(`/traffic?from=${from}&to=${to}`);
        }}
      >
        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
          <select name="from" key={loc.neighbourhood} defaultValue={loc.neighbourhood} className={sel} aria-label="From">
            {NEIGHBOURHOODS.map((n) => (
              <option key={n.slug} value={n.slug} className="bg-elev">
                {n.name}
              </option>
            ))}
          </select>
          <ArrowRight className="size-4 text-subtle" aria-hidden />
          <select value={to} onChange={(e) => setTo(e.target.value)} className={sel} aria-label="To">
            {NEIGHBOURHOODS.map((n) => (
              <option key={n.slug} value={n.slug} className="bg-elev">
                {n.name}
              </option>
            ))}
          </select>
        </div>
        <button className="focus-ring btn-primary rounded-lg py-2 text-sm font-medium">Compare now, +30, +60 min</button>
      </form>
      <p className="mt-auto text-[11px] text-subtle">Live traffic needs the Google Routes API; otherwise you&apos;ll see a labelled estimate.</p>
    </Card>
  );
}
