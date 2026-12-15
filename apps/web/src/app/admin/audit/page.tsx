import { getRepository } from "@/lib/data";
import { Card, EmptyState } from "@/components/ui/primitives";

export default async function AuditAdmin() {
  const entries = await (await getRepository()).listAudit(200);
  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight">Audit log</h1>
        <p className="text-sm text-muted">Every administrative change. In Supabase this is written by database triggers, so it can&apos;t be skipped by the app.</p>
      </div>
      {entries.length ? (
        <Card className="overflow-x-auto">
          <table className="w-full min-w-[600px] text-sm">
            <thead>
              <tr className="text-left text-xs text-subtle">
                <th className="px-4 py-3 font-medium">When</th>
                <th className="px-4 py-3 font-medium">Who</th>
                <th className="px-4 py-3 font-medium">Action</th>
                <th className="px-4 py-3 font-medium">Entity</th>
              </tr>
            </thead>
            <tbody>
              {entries.map((e) => (
                <tr key={e.id} className="border-t border-line">
                  <td className="px-4 py-2 text-muted">{new Date(e.at).toLocaleString("en-IN")}</td>
                  <td className="px-4 py-2">{e.actor}</td>
                  <td className="px-4 py-2 font-mono text-xs">{e.action}</td>
                  <td className="px-4 py-2 text-muted">
                    {e.entityType} · <span className="font-mono text-xs">{e.entityId.slice(0, 12)}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      ) : (
        <EmptyState icon="🗒️" title="No changes logged yet" />
      )}
    </div>
  );
}
