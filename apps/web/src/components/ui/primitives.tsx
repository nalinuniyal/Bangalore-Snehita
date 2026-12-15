import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/cn";

export function Card({ className, hover, ...props }: ComponentProps<"div"> & { hover?: boolean }) {
  return <div className={cn("glass rounded-2xl", hover && "glass-hover", className)} {...props} />;
}

type BtnVariant = "primary" | "ghost" | "outline" | "danger";
const btnBase = "focus-ring inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium transition active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none";
const btnVariants: Record<BtnVariant, string> = {
  primary: "btn-primary shadow-glow hover:brightness-110",
  ghost: "text-muted hover:text-fg hover:bg-surface-strong",
  outline: "border border-line-strong text-fg hover:bg-surface-strong",
  danger: "bg-danger/15 text-danger border border-danger/30 hover:bg-danger/25",
};

export function Button({ variant = "primary", className, ...props }: ComponentProps<"button"> & { variant?: BtnVariant }) {
  return <button className={cn(btnBase, btnVariants[variant], className)} {...props} />;
}

export function ButtonLink({ variant = "primary", className, ...props }: ComponentProps<typeof Link> & { variant?: BtnVariant }) {
  return <Link className={cn(btnBase, btnVariants[variant], className)} {...props} />;
}

export function Badge({ tone = "neutral", className, children, title }: { tone?: "neutral" | "purple" | "cyan" | "success" | "warning" | "danger"; className?: string; children: ReactNode; title?: string }) {
  const tones = {
    neutral: "bg-surface-strong text-muted border-line",
    purple: "bg-purple-soft text-purple border-purple/30",
    cyan: "bg-cyan-soft text-cyan border-cyan/30",
    success: "bg-success/12 text-success border-success/30",
    warning: "bg-warning/12 text-warning border-warning/30",
    danger: "bg-danger/12 text-danger border-danger/30",
  };
  return (
    <span title={title} className={cn("inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium leading-5 whitespace-nowrap", tones[tone], className)}>
      {children}
    </span>
  );
}

export function Chip({ active, className, ...props }: ComponentProps<"button"> & { active?: boolean }) {
  return (
    <button
      aria-pressed={active}
      className={cn(
        "focus-ring inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm whitespace-nowrap transition",
        active ? "border-purple/60 bg-purple-soft text-fg shadow-glow" : "border-line bg-surface text-muted hover:text-fg hover:border-line-strong",
        className,
      )}
      {...props}
    />
  );
}

export function ChipLink({ active, className, ...props }: ComponentProps<typeof Link> & { active?: boolean }) {
  return (
    <Link
      aria-current={active ? "true" : undefined}
      className={cn(
        "focus-ring inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm whitespace-nowrap transition",
        active ? "border-purple/60 bg-purple-soft text-fg" : "border-line bg-surface text-muted hover:text-fg hover:border-line-strong",
        className,
      )}
      {...props}
    />
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("skeleton rounded-xl", className)} aria-hidden />;
}

export function SectionHeader({ title, subtitle, action, className }: { title: ReactNode; subtitle?: ReactNode; action?: ReactNode; className?: string }) {
  return (
    <div className={cn("mb-3 flex items-end justify-between gap-3", className)}>
      <div>
        <h2 className="font-display text-lg font-semibold tracking-tight text-fg">{title}</h2>
        {subtitle && <p className="text-sm text-muted">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export function EmptyState({ icon, title, body, action }: { icon?: ReactNode; title: string; body?: ReactNode; action?: ReactNode }) {
  return (
    <Card className="flex flex-col items-center gap-2 px-6 py-10 text-center">
      <div className="mb-1 grid size-14 place-items-center rounded-2xl bg-purple-soft text-2xl">{icon ?? "🧭"}</div>
      <h3 className="font-display text-base font-semibold">{title}</h3>
      {body && <p className="max-w-sm text-sm text-muted">{body}</p>}
      {action && <div className="mt-2">{action}</div>}
    </Card>
  );
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5 text-sm">
      <span className="font-medium text-fg">{label}</span>
      {children}
      {hint && <span className="text-xs text-subtle">{hint}</span>}
    </label>
  );
}

export const inputCls =
  "focus-ring w-full rounded-xl border border-line bg-surface px-3 py-2.5 text-sm text-fg placeholder:text-subtle transition focus:border-purple/60";
