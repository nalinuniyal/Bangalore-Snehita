import Link from "next/link";
import { Plus } from "lucide-react";
import { VERIFICATION_FLOW, neighbourhoodBySlug, type VerificationStatus } from "@snehita/shared";
import { getRepository } from "@/lib/data";
import { StatusBadge } from "@/components/provenance";
import { Badge, ButtonLink, Card, ChipLink, inputCls } from "@/components/ui/primitives";

export default async function BusinessesAdmin({ searchParams }: { searchParams: Promise<{ q?: string; status?: string }> }) {
  const { q, status } = await searchParams;
  const all = await (await getRepository()).listBusinesses({ includeUnpublished: true });
  const rows = all.filter((b) => (!status || b.status === status) && (!q || b.name.toLowerCase().includes(q.toLowerCase()) || b.slug.includes(q.toLowerCase())));
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-2xl font-bold tracking-tight">Businesses</h1>
        <ButtonLink href="/admin/businesses/new">
          <Plus className="size-4" /> Add place
        </ButtonLink>
      </div>
      <form className="flex gap-2">
        <input name="q" defaultValue={q} placeholder="Search by name or slug" className={inputCls + " max-w-sm"} />
        {status && <input type="hidden" name="status" value={status} />}
      </form>
      <div className="flex flex-wrap gap-2">
        <ChipLink href={`/admin/businesses${q ? `?q=${q}` : ""}`} active={!status}>
          All ({all.length})
        </ChipLink>
        {VERIFICATION_FLOW.map((s) => (
          <ChipLink key={s} href={`/admin/businesses?status=${s}${q ? `&q=${q}` : ""}`} active={status === s}>
            {s.replace("_", " ")} ({all.filter((b) => b.status === s).length})
          </ChipLink>
        ))}
      </div>
      <Card className="overflow-x-auto">
        <table className="w-full min-w-[720px] text-sm">
          <thead>
            <tr className="text-left text-xs text-subtle">
              <th className="px-4 py-3 font-medium">Name</th>
              <th className="px-4 py-3 font-medium">Neighbourhood</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">Menu</th>
              <th className="px-4 py-3 font-medium">Last verified</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((b) => (
              <tr key={b.id} className="border-t border-line hover:bg-surface-strong">
                <td className="px-4 py-2.5">
                  <Link href={`/admin/businesses/${b.id}`} className="font-medium text-fg hover:text-cyan">
                    {b.name}
                  </Link>
                  {b.isDemo && (
                    <Badge tone="warning" className="ml-2">
                      Demo
                    </Badge>
                  )}
                  <p className="text-xs text-subtle">{b.slug}</p>
                </td>
                <td className="px-4 py-2.5 text-muted">{neighbourhoodBySlug(b.neighbourhood)?.name ?? b.neighbourhood}</td>
                <td className="px-4 py-2.5">
                  <StatusBadge value={b.status as VerificationStatus} />
                </td>
                <td className="px-4 py-2.5 text-muted tabular-nums">{b.menu.length}</td>
                <td className="px-4 py-2.5 text-muted">{b.lastVerifiedAt ? new Date(b.lastVerifiedAt).toLocaleDateString("en-IN") : "Never"}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!rows.length && <p className="p-6 text-center text-sm text-muted">No places match.</p>}
      </Card>
    </div>
  );
}
