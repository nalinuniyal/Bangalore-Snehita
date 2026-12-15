import Link from "next/link";
import { getRepository } from "@/lib/data";
import { reportStatusAction } from "../actions";
import { Badge, Button, Card, EmptyState } from "@/components/ui/primitives";

export default async function ReportsAdmin() {
  const repo = await getRepository();
  const [reports, all] = await Promise.all([repo.listReports(), repo.listBusinesses({ includeUnpublished: true })]);
  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight">Reports & feedback</h1>
        <p className="text-sm text-muted">“Report outdated info” submissions from users. Community moderation queues (posts, reviews, tips) join here in Phase 3.</p>
      </div>
      {reports.length === 0 ? (
        <EmptyState icon="📭" title="No reports yet" body="When users flag outdated or incorrect information, it shows up here." />
      ) : (
        <div className="flex flex-col gap-2">
          {reports.map((r) => {
            const biz = all.find((b) => b.id === r.entityId);
            return (
              <Card key={r.id} className="flex flex-wrap items-center gap-3 p-4">
                <div className="min-w-0 flex-1">
                  <p className="font-medium">
                    {biz ? <Link href={`/admin/businesses/${biz.id}`} className="hover:text-cyan">{biz.name}</Link> : `${r.entityType} ${r.entityId.slice(0, 8)}`}{" "}
                    <Badge tone="warning">{r.reason}</Badge>
                  </p>
                  {r.details && <p className="mt-1 text-sm text-muted">{r.details}</p>}
                  <p className="mt-1 text-xs text-subtle">{new Date(r.at).toLocaleString("en-IN")}</p>
                </div>
                <Badge tone={r.status === "open" ? "purple" : r.status === "resolved" ? "success" : "neutral"}>{r.status}</Badge>
                <form action={reportStatusAction} className="flex gap-1">
                  <input type="hidden" name="id" value={r.id} />
                  {r.status !== "reviewing" && r.status === "open" && (
                    <Button name="status" value="reviewing" variant="outline" className="px-3 py-1.5">
                      Start review
                    </Button>
                  )}
                  {r.status !== "resolved" && (
                    <Button name="status" value="resolved" className="px-3 py-1.5">
                      Resolve
                    </Button>
                  )}
                  {r.status !== "dismissed" && r.status !== "resolved" && (
                    <Button name="status" value="dismissed" variant="ghost" className="px-3 py-1.5">
                      Dismiss
                    </Button>
                  )}
                </form>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
