"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Activity, ClipboardCheck, FileClock, Flag, LayoutDashboard, MapPinned, Network, Store, Users, Layers } from "lucide-react";
import { cn } from "@/lib/cn";

const NAV = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { href: "/admin/businesses", label: "Businesses", icon: Store },
  { href: "/admin/verification", label: "Verification queue", icon: ClipboardCheck },
  { href: "/admin/reports", label: "Reports & feedback", icon: Flag },
  { href: "/admin/neighbourhoods", label: "Neighbourhoods & categories", icon: MapPinned },
  { href: "/admin/content", label: "Menus, tips, events, community", icon: Layers },
  { href: "/admin/users", label: "Users & roles", icon: Users },
  { href: "/admin/audit", label: "Audit log", icon: FileClock },
  { href: "/admin/integrations", label: "API health & sources", icon: Network },
];

export function AdminNav() {
  const path = usePathname();
  return (
    <nav aria-label="Admin" className="flex gap-1 overflow-x-auto lg:flex-col">
      {NAV.map((n) => {
        const active = n.exact ? path === n.href : path.startsWith(n.href);
        return (
          <Link key={n.href} href={n.href} aria-current={active ? "page" : undefined} className={cn("focus-ring flex shrink-0 items-center gap-2.5 rounded-xl px-3 py-2 text-sm", active ? "bg-purple-soft text-fg" : "text-muted hover:bg-surface-strong hover:text-fg")}>
            <n.icon className={cn("size-4", active ? "text-purple" : "text-subtle")} /> {n.label}
          </Link>
        );
      })}
      <Link href="/home" className="focus-ring mt-2 flex shrink-0 items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-subtle hover:text-fg">
        <Activity className="size-4" /> Back to app
      </Link>
    </nav>
  );
}
