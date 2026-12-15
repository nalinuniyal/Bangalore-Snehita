import type { Metadata } from "next";
import { requireStaff } from "@/lib/admin";
import { isSupabaseConfigured } from "@/lib/env";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { Badge } from "@/components/ui/primitives";
import { AdminNav } from "./admin-nav";

export const metadata: Metadata = { title: { default: "Admin", template: "%s · Admin · Bangalore Snehita" }, robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireStaff();
  const demo = !isSupabaseConfigured();
  return (
    <div className="mx-auto flex min-h-dvh max-w-[1440px] flex-col lg:flex-row">
      <aside className="flex flex-col gap-5 border-b border-line px-4 py-4 lg:sticky lg:top-0 lg:h-dvh lg:w-72 lg:border-b-0 lg:border-r lg:py-6">
        <div className="flex items-center justify-between">
          <Logo href="/admin" />
          <ThemeToggle />
        </div>
        <div className="flex items-center gap-2 text-xs text-muted">
          <Badge tone="purple">Admin</Badge> {user.displayName} · {user.role}
        </div>
        <AdminNav />
      </aside>
      <main id="main" className="flex-1 px-4 py-6 sm:px-8">
        {demo && (
          <div className="mb-5 rounded-xl border border-warning/30 bg-warning/10 px-4 py-3 text-sm text-warning">
            Demo admin: Supabase isn&apos;t configured, so changes are kept in server memory and reset on restart. Demo admin access is disabled in production unless ALLOW_DEMO_ADMIN=true.
          </div>
        )}
        {children}
      </main>
    </div>
  );
}
