import { CheckCircle2, CircleDashed } from "lucide-react";
import { integrationStatus } from "@/lib/env";
import { getRepository } from "@/lib/data";
import { getWeather } from "@/lib/providers/weather";
import { ProvenanceBadge } from "@/components/provenance";
import { Badge, ButtonLink, Card, SectionHeader } from "@/components/ui/primitives";

export const dynamic = "force-dynamic";

async function timed<T>(fn: () => Promise<T>) {
  const t = Date.now();
  try {
    const value = await fn();
    return { ok: true as const, ms: Date.now() - t, value };
  } catch (e) {
    return { ok: false as const, ms: Date.now() - t, error: e instanceof Error ? e.message : String(e) };
  }
}

export default async function IntegrationsAdmin() {
  const items = integrationStatus();
  const repo = await getRepository();
  const [db, wx] = await Promise.all([timed(() => repo.listNeighbourhoods()), timed(() => getWeather())]);
  const all = await repo.listBusinesses({ includeUnpublished: true });
  const sources = new Map<string, { label: string; kind: string; count: number }>();
  for (const b of all) for (const s of b.sources) {
    const k = `${s.kind}:${s.label}`;
    sources.set(k, { label: s.label, kind: s.kind, count: (sources.get(k)?.count ?? 0) + 1 });
  }
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight">API health & data sources</h1>
          <p className="text-sm text-muted">Live checks run when this page loads.</p>
        </div>
        <ButtonLink href="/setup" variant="outline">
          Setup guide
        </ButtonLink>
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        <Card className="p-4">
          <p className="text-sm font-medium">Database ({repo.mode})</p>
          <p className={`mt-1 text-sm ${db.ok ? "text-success" : "text-danger"}`}>{db.ok ? `Healthy · ${db.ms} ms` : `Error: ${db.error}`}</p>
        </Card>
        <Card className="p-4">
          <p className="text-sm font-medium">Weather provider</p>
          {wx.ok ? (
            <p className="mt-1 flex items-center gap-2 text-sm">
              <ProvenanceBadge value={wx.value.provenance} /> {wx.value.provider} · {wx.ms} ms
            </p>
          ) : (
            <p className="mt-1 text-sm text-danger">Error: {wx.error}</p>
          )}
        </Card>
      </div>
      <Card className="p-5">
        <SectionHeader title="Integrations" />
        <ul className="flex flex-col gap-2 text-sm">
          {items.map((i) => (
            <li key={i.key} className="flex flex-wrap items-center gap-3 rounded-lg border border-line px-3 py-2">
              {i.configured ? <CheckCircle2 className="size-4 text-success" /> : <CircleDashed className="size-4 text-warning" />}
              <span className="font-medium">{i.name}</span>
              <span className="text-xs text-subtle">{i.envVars.join(" · ")}</span>
              <Badge tone={i.configured ? "success" : "warning"} className="ml-auto">
                {i.configured ? "Configured" : "Fallback"}
              </Badge>
            </li>
          ))}
        </ul>
      </Card>
      <Card className="p-5">
        <SectionHeader title="Content sources" subtitle="Attribution attached to catalogue records" />
        <table className="w-full text-sm">
          <tbody>
            {[...sources.values()].map((s) => (
              <tr key={s.label + s.kind} className="border-t border-line">
                <td className="py-2">{s.label}</td>
                <td className="py-2">
                  <Badge tone={s.kind === "demo" ? "warning" : "cyan"}>{s.kind}</Badge>
                </td>
                <td className="py-2 text-right tabular-nums">{s.count} places</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
