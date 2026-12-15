import { CATEGORIES } from "@snehita/shared";
import { getRepository } from "@/lib/data";
import { Card, SectionHeader } from "@/components/ui/primitives";

export default async function NeighbourhoodsAdmin() {
  const repo = await getRepository();
  const [nbs, all] = await Promise.all([repo.listNeighbourhoods(), repo.listBusinesses({ includeUnpublished: true })]);
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight">Neighbourhoods & categories</h1>
        <p className="text-sm text-muted">
          Reference data. Edit names, taglines and boundaries in Supabase (tables <code className="text-cyan">neighbourhoods</code>, <code className="text-cyan">business_categories</code>); changes are audit-logged.
        </p>
      </div>
      <Card className="overflow-x-auto p-5">
        <SectionHeader title={`Neighbourhoods (${nbs.length})`} />
        <table className="w-full min-w-[640px] text-sm">
          <thead>
            <tr className="text-left text-xs text-subtle">
              <th className="pb-2 font-medium">Name</th>
              <th className="pb-2 font-medium">Kannada</th>
              <th className="pb-2 font-medium">Centroid</th>
              <th className="pb-2 font-medium">Metro</th>
              <th className="pb-2 text-right font-medium">Places</th>
            </tr>
          </thead>
          <tbody>
            {nbs.map((n) => (
              <tr key={n.slug} className="border-t border-line">
                <td className="py-2 font-medium">{n.name}</td>
                <td className="py-2 text-muted">{n.nameKn}</td>
                <td className="py-2 font-mono text-xs text-muted">
                  {n.lat.toFixed(4)}, {n.lng.toFixed(4)}
                </td>
                <td className="py-2 text-muted">{n.metroStations.join(", ") || "–"}</td>
                <td className="py-2 text-right tabular-nums">{all.filter((b) => b.neighbourhood === n.slug).length}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
      <Card className="p-5">
        <SectionHeader title={`Categories (${CATEGORIES.length})`} />
        <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {CATEGORIES.map((c) => (
            <li key={c.slug} className="flex items-center justify-between rounded-lg border border-line px-3 py-2 text-sm">
              <span>
                {c.emoji} {c.name}
              </span>
              <span className="tabular-nums text-muted">{all.filter((b) => b.categories.includes(c.slug)).length}</span>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
