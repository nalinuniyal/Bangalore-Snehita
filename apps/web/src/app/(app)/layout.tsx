import Link from "next/link";
import { LogOut } from "lucide-react";
import { getSessionUser, hasRole } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/env";
import { BottomNav, SidebarNav } from "@/components/app-nav";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { ButtonLink } from "@/components/ui/primitives";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await getSessionUser();
  const demo = !isSupabaseConfigured();
  return (
    <div className="mx-auto flex min-h-dvh max-w-[1440px]">
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col gap-6 border-r border-line px-4 py-6 lg:flex">
        <Logo href="/home" />
        <SidebarNav isStaff={hasRole(user, "moderator")} />
        <div className="mt-auto flex flex-col gap-3">
          {demo && (
            <Link href="/setup" className="rounded-xl border border-warning/30 bg-warning/10 px-3 py-2 text-xs text-warning">
              Demo mode: connect Supabase to save data for real.
            </Link>
          )}
          <div className="flex items-center gap-2">
            {user ? (
              <>
                <div className="grid size-9 place-items-center rounded-xl bg-purple-soft font-display text-sm font-semibold text-purple">{user.displayName[0]?.toUpperCase()}</div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{user.displayName}</p>
                  <p className="text-[11px] text-subtle">{user.mode === "demo" ? "Demo account" : user.role}</p>
                </div>
                <form action="/api/auth/signout" method="post">
                  <button className="focus-ring grid size-9 place-items-center rounded-xl text-subtle hover:text-fg" aria-label="Sign out">
                    <LogOut className="size-4" />
                  </button>
                </form>
              </>
            ) : (
              <ButtonLink href="/login" className="flex-1">
                Sign in
              </ButtonLink>
            )}
            <ThemeToggle />
          </div>
        </div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-line bg-bg/70 px-4 py-3 backdrop-blur-xl lg:hidden">
          <Logo href="/home" />
          <div className="flex items-center gap-2">
            {!user && (
              <ButtonLink href="/login" variant="outline" className="px-3 py-2">
                Sign in
              </ButtonLink>
            )}
            <ThemeToggle />
          </div>
        </header>
        <main id="main" className="flex-1 px-4 pb-28 pt-5 sm:px-6 lg:px-10 lg:pb-12 lg:pt-8">
          {children}
        </main>
      </div>
      <BottomNav />
    </div>
  );
}
