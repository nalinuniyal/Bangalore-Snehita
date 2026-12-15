import Link from "next/link";
import { AlertTriangle, CheckCircle2, ClipboardCheck, Flag, Store } from "lucide-react";
import { VERIFICATION_FLOW } from "@snehita/shared";
import { getRepository } from "@/lib/data";
import { integrationStatus } from "@/lib/env";
import { StatusBadge } from "@/components/provenance";
import { Card, SectionHeader } from "@/components/ui/primitives";

const STALE_DAYS = 90;

export default async function AdminDashboard() {
  const repo = await getRepository();
  const [all, nbs, logs, reports] = await Promise.all([repo.listBusinesses({ includeUnpublished: true }), repo.listNeighbourhoods(), repo.listVerificationLogs(8), repo.listReports()]);
  const byStatus = Object.fromEntries(VERIFICATION_FLOW.map((s) => [s, all.filter((b) => b.status === s).length]));
  const now = Date.now();
  const stale = all.filter((b) => !b.lastVerifiedAt || now - Date.parse(b.lastVerifiedAt) > STALE_DAYS * 86400_000);
  const openReports = reports.filter((r) => r.status === "open" || r.status === "reviewing");
  const integrations = integrationStatus();
  const coverage = nbs.map((n) => ({ n, count: all.filter((b) => b.neighbourhood === n.slug).length })).sort((a, b) => a.count - b.count);

  const stat = (label: string, value: number | string, icon: React.ReactNode, href: string, tone = "text-fg") => (
    <Link href={href} className="glass glass-hover focus-ring flex items-center gap-4 rounded-2xl p-4">
      <div className="grid size-11 place-items-center rounded-xl bg-purple-soft">{icon}</div>
      <div>
        <p className={`font-display text-2xl font-semibold ${tone}`}>{value}</p>
        <p className="text-xs text-muted">{label}</p>
      </div>
    </Link>
  );

  return (
    <div className="flex flex-col gap-6">
      <h1 className="font-display text-2xl font-bold tracking-tight">Dashboard</h1>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {stat("Places in catalogue", all.length, <Store className="size-5 text-purple" />, "/admin/businesses")}
        {stat("Awaiting review", byStatus.review ?? 0, <ClipboardCheck className="size-5 text-purple" />, "/admin/verification")}
        {stat(`Not verified in ${STALE_DAYS} days`, stale.length, <AlertTriangle className="size-5 text-warning" />, "/admin/verification?filter=stale", stale.length ? "text-warning" : "text-fg")}
        {stat("Open reports", openReports.length, <Flag className="size-5 text-purple" />, "/admin/reports")}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <SectionHeader title="Verification pipeline" subtitle="Draft → Review → Verified → Published → Needs refresh / Expired" />
          <table className="w-full text-sm">
            <tbody>
              {VERIFICATION_FLOW.map((s) => (
                <tr key={s} className="border-t border-line">
                  <td className="py-2">
                    <StatusBadge value={s} />
                  </td>
                  <td className="py-2 text-right font-display font-semibold tabular-nums">{byStatus[s]}</td>
                </tr>
              ))}
              <tr className="border-t border-line">
                <td className="py-2 text-muted">Demo records (unverified seed)</td>
                <td className="py-2 text-right font-display font-semibold tabular-nums">{all.filter((b) => b.isDemo).length}</td>
              </tr>
            </tbody>
          </table>
        </Card>

        <Card className="p-5">
          <SectionHeader title="Integrations" action={<Link href="/admin/integrations" className="text-sm text-cyan hover:underline">Details</Link>} />
          <ul className="flex flex-col gap-2 text-sm">
            {integrations.map((i) => (
              <li key={i.key} className="flex items-center justify-between rounded-lg border border-line px-3 py-2">
                <span>{i.name}</span>
                {i.configured ? (
                  <span className="flex items-center gap-1 text-success">
                    <CheckCircle2 className="size-4" /> Connected
                  </span>
                ) : (
                  <span className="text-warning">Fallback mode</span>
                )}
              </li>
            ))}
          </ul>
        </Card>

        <Card className="p-5">
          <SectionHeader title="Coverage by neighbourhood" subtitle="Thinnest areas first" />
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-subtle">
                <th className="pb-2 font-medium">Neighbourhood</th>
                <th className="pb-2 text-right font-medium">Places</th>
              </tr>
            </thead>
            <tbody>
              {coverage.map(({ n, count }) => (
                <tr key={n.slug} className="border-t border-line">
                  <td className="py-1.5">{n.name}</td>
                  <td className={`py-1.5 text-right tabular-nums ${count === 0 ? "text-warning" : ""}`}>{count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>

        <Card className="p-5">
          <SectionHeader title="Recent verification activity" />
          {logs.length ? (
            <ul className="flex flex-col gap-2 text-sm">
              {logs.map((l) => (
                <li key={l.id} className="flex flex-wrap items-center gap-2 border-t border-line pt-2">
                  <span className="font-medium">{l.entityName ?? l.entityId.slice(0, 8)}</span>
                  {l.from && <StatusBadge value={l.from} />} → <StatusBadge value={l.to} />
                  <span className="ml-auto text-xs text-subtle">
                    {l.actor} · {new Date(l.at).toLocaleString("en-IN", { dateStyle: "short", timeStyle: "short" })}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted">No verification activity yet. Start with the verification queue.</p>
          )}
        </Card>
      </div>
    </div>
  );
}
