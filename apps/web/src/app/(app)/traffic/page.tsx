import type { Metadata } from "next";
import { NEIGHBOURHOODS } from "@snehita/shared";
import { getRepository } from "@/lib/data";
import { TrafficPlanner, type LocOption } from "@/components/traffic-planner";

export const metadata: Metadata = { title: "Traffic intelligence" };

export default async function TrafficPage({ searchParams }: { searchParams: Promise<{ from?: string; to?: string }> }) {
  const sp = await searchParams;
  const repo = await getRepository();
  const places = await repo.listBusinesses();
  const options: LocOption[] = [
    ...NEIGHBOURHOODS.map((n) => ({ value: `nb:${n.slug}`, label: n.name, group: "Neighbourhoods" as const })),
    ...places.map((p) => ({ value: `place:${p.slug}`, label: p.name, group: "Places" as const })),
  ];
  const norm = (v?: string) => {
    if (!v) return undefined;
    if (NEIGHBOURHOODS.some((n) => n.slug === v)) return `nb:${v}`;
    if (places.some((p) => p.slug === v)) return `place:${v}`;
    return options.some((o) => o.value === v) ? v : undefined;
  };
  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-5">
      <div>
        <h1 className="font-display text-3xl font-bold tracking-tight">
          When should I <span className="text-gradient">leave?</span>
        </h1>
        <p className="text-sm text-muted">Compare departure times, see alternatives and know exactly how fresh the data is.</p>
      </div>
      <TrafficPlanner options={options} initialFrom={norm(sp.from)} initialTo={norm(sp.to)} />
    </div>
  );
}
