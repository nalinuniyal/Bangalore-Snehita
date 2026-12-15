import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { PreferencesForm } from "@/components/preferences-form";
import { Badge, Card } from "@/components/ui/primitives";

export const metadata: Metadata = { title: "Profile" };

export default async function ProfilePage() {
  const user = await getSessionUser();
  if (!user) redirect("/login?next=/profile");
  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-6">
      <Card className="flex items-center gap-4 p-5">
        <div className="btn-primary grid size-14 place-items-center rounded-2xl font-display text-2xl font-bold">{user.displayName[0]?.toUpperCase()}</div>
        <div className="min-w-0 flex-1">
          <h1 className="font-display text-2xl font-bold tracking-tight">{user.displayName}</h1>
          <p className="truncate text-sm text-muted">{user.email ?? (user.mode === "demo" ? "Demo account (not stored on a server)" : "")}</p>
        </div>
        <div className="flex flex-col items-end gap-1">
          {user.role !== "user" && <Badge tone="purple">{user.role}</Badge>}
          <form action="/api/auth/signout" method="post">
            <button className="text-sm text-muted hover:text-fg">Sign out</button>
          </form>
        </div>
      </Card>
      <div>
        <h2 className="font-display text-lg font-semibold">Your preferences</h2>
        <p className="mb-3 text-sm text-muted">Help Snehita tailor recommendations. You can edit or delete these any time.</p>
        <PreferencesForm />
      </div>
    </div>
  );
}
