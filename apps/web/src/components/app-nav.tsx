"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bot, CalendarHeart, Car, Compass, Home, MapPinned, Settings2, ShieldCheck, User, UtensilsCrossed } from "lucide-react";
import { cn } from "@/lib/cn";

export const PRIMARY_NAV = [
  { href: "/home", label: "Home", icon: Home },
  { href: "/explore", label: "Explore", icon: Compass },
  { href: "/ai", label: "Snehita AI", icon: Bot },
  { href: "/plans", label: "My Plans", icon: CalendarHeart },
  { href: "/profile", label: "Profile", icon: User },
];

const SECONDARY_NAV = [
  { href: "/food", label: "Food & Drink", icon: UtensilsCrossed },
  { href: "/traffic", label: "Traffic", icon: Car },
  { href: "/neighbourhoods", label: "Neighbourhoods", icon: MapPinned },
];

const isActive = (path: string, href: string) => path === href || path.startsWith(href + "/");

export function SidebarNav({ isStaff }: { isStaff: boolean }) {
  const path = usePathname();
  const item = (n: { href: string; label: string; icon: typeof Home }) => (
    <Link
      key={n.href}
      href={n.href}
      aria-current={isActive(path, n.href) ? "page" : undefined}
      className={cn(
        "focus-ring group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition",
        isActive(path, n.href) ? "bg-purple-soft text-fg shadow-glow" : "text-muted hover:bg-surface-strong hover:text-fg",
      )}
    >
      <n.icon className={cn("size-[18px]", isActive(path, n.href) ? "text-purple" : "text-subtle group-hover:text-fg")} />
      {n.label}
      {n.href === "/ai" && <span className="ml-auto size-1.5 rounded-full bg-cyan pulse-dot" aria-hidden />}
    </Link>
  );
  return (
    <nav aria-label="Main" className="flex flex-col gap-1">
      {PRIMARY_NAV.map(item)}
      <div className="mx-3 my-3 h-px bg-line" />
      <p className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-subtle">Discover</p>
      {SECONDARY_NAV.map(item)}
      {isStaff && (
        <>
          <div className="mx-3 my-3 h-px bg-line" />
          {item({ href: "/admin", label: "Admin", icon: ShieldCheck })}
        </>
      )}
      <div className="mx-3 my-3 h-px bg-line" />
      {item({ href: "/setup", label: "Integrations", icon: Settings2 })}
    </nav>
  );
}

export function BottomNav() {
  const path = usePathname();
  return (
    <nav aria-label="Main" className="glass fixed inset-x-3 bottom-3 z-40 rounded-2xl px-1.5 pb-[max(env(safe-area-inset-bottom),0.25rem)] pt-1 lg:hidden">
      <ul className="grid grid-cols-5">
        {PRIMARY_NAV.map((n) => {
          const active = isActive(path, n.href);
          const ai = n.href === "/ai";
          return (
            <li key={n.href}>
              <Link href={n.href} aria-current={active ? "page" : undefined} className="focus-ring flex flex-col items-center gap-0.5 rounded-xl py-1.5 text-[10.5px]">
                <span className={cn("grid place-items-center rounded-xl transition", ai ? "btn-primary size-10 -mt-4 shadow-glow" : "size-8", active && !ai && "bg-purple-soft")}>
                  <n.icon className={cn("size-[19px]", ai ? "text-white" : active ? "text-purple" : "text-subtle")} />
                </span>
                <span className={active ? "text-fg" : "text-subtle"}>{n.label === "Snehita AI" ? "Snehita" : n.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
