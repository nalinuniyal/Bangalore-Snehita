import { isSupabaseConfigured } from "@/lib/env";
import { getSupabaseServer } from "@/lib/supabase/server";
import { requireStaff } from "@/lib/admin";
import { Badge, Card, EmptyState } from "@/components/ui/primitives";

export default async function UsersAdmin() {
  await requireStaff("admin");
  if (!isSupabaseConfigured()) {
    return <EmptyState icon="👥" title="User management needs Supabase" body="In demo mode there are no stored accounts. Connect Supabase to manage users and roles." />;
  }
  const sb = await getSupabaseServer();
  const { data } = await sb!.from("admin_users").select("role, created_at, profile:profiles!admin_users_user_id_fkey(display_name)").order("created_at");
  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight">Users & roles</h1>
        <p className="text-sm text-muted">
          Roles: contributor &lt; moderator &lt; editor &lt; admin. Grant a role with SQL: <code className="text-cyan">insert into admin_users (user_id, role) values (&apos;&lt;uuid&gt;&apos;, &apos;editor&apos;);</code>
        </p>
      </div>
      <Card className="p-5">
        <ul className="flex flex-col gap-2 text-sm">
          {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
          {(data ?? []).map((u: any, i: number) => (
            <li key={i} className="flex items-center justify-between rounded-lg border border-line px-3 py-2">
              <span>{u.profile?.display_name ?? "Unknown"}</span>
              <Badge tone="purple">{u.role}</Badge>
            </li>
          ))}
        </ul>
        {!data?.length && <p className="text-sm text-muted">No staff yet.</p>}
      </Card>
    </div>
  );
}
