import Link from "next/link";
import { neighbourhoodBySlug } from "@snehita/shared";
import { getRepository } from "@/lib/data";
import { StatusBadge } from "@/components/provenance";
import { Badge, Card, ChipLink, EmptyState } from "@/components/ui/primitives";

const STALE_DAYS = 90;

export default async function VerificationQueue({ searchParams }: { searchParams: Promise<{ filter?: string }> }) {
  const { filter = "review" } = await searchParams;
  const all = await (await getRepository()).listBusinesses({ includeUnpublished: true });
  const now = Date.now();
  const isStale = (d: string | null) => !d || now - Date.parse(d) > STALE_DAYS * 86400_000;
  const groups = {
    review: all.filter((b) => b.status === "review"),
    needs_refresh: all.filter((b) => b.status === "needs_refresh"),
    verified: all.filter((b) => b.status === "verified"),
    stale: all.filter((b) => b.status === "published" && isStale(b.lastVerifiedAt)),
    hours: all.filter((b) => !b.hoursVerified),
  };
  const rows = groups[filter as keyof typeof groups] ?? groups.review;
  const labels: Record<keyof typeof groups, string> = {
    review: "Awaiting review",
    needs_refresh: "Needs refresh",
    verified: "Verified, ready to publish",
    stale: `Published, not verified in ${STALE_DAYS}d`,
    hours: "Hours unverified",
  };
  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight">Verification queue</h1>
        <p className="text-sm text-muted">Data freshness monitoring and content verification. Open a place to check it against its source and move it along the workflow.</p>
      </div>
      <div className="flex flex-wrap gap-2">
        {(Object.keys(groups) as (keyof typeof groups)[]).map((k) => (
          <ChipLink key={k} href={`/admin/verification?filter=${k}`} active={filter === k}>
            {labels[k]} ({groups[k].length})
          </ChipLink>
        ))}
      </div>
      {rows.length ? (
        <div className="grid gap-3 md:grid-cols-2">
          {rows.map((b) => (
            <Link key={b.id} href={`/admin/businesses/${b.id}`} className="glass glass-hover focus-ring flex flex-col gap-2 rounded-2xl p-4">
              <div className="flex items-center justify-between gap-2">
                <p className="font-medium">{b.name}</p>
                <StatusBadge value={b.status} />
              </div>
              <p className="text-xs text-subtle">
                {neighbourhoodBySlug(b.neighbourhood)?.name} · sources: {b.sources.map((s) => s.label).join(", ") || "none"}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {b.isDemo && <Badge tone="warning">Demo seed</Badge>}
                {!b.hoursVerified && <Badge>Hours unverified</Badge>}
                {b.menu.some((m) => !m.verified) && <Badge>Menu unverified</Badge>}
                {!b.website && <Badge>No official website</Badge>}
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <EmptyState icon="✅" title="Nothing here" body="This queue is clear." />
      )}
    </div>
  );
}
