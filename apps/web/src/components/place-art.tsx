import { categoryBySlug, type CategorySlug } from "@snehita/shared";
import { cn } from "@/lib/cn";

const ACCENTS: Record<string, string> = {
  amber: "from-amber-500/50 via-orange-500/30 to-purple-600/30",
  orange: "from-orange-500/45 via-rose-500/25 to-purple-600/30",
  rose: "from-rose-500/45 via-fuchsia-500/30 to-indigo-600/30",
  red: "from-red-500/45 via-orange-500/25 to-purple-700/30",
  teal: "from-teal-400/40 via-cyan-500/25 to-indigo-600/30",
  green: "from-emerald-400/40 via-teal-500/25 to-indigo-600/30",
  cyan: "from-cyan-400/45 via-sky-500/25 to-purple-600/30",
  violet: "from-violet-500/50 via-purple-500/30 to-cyan-500/25",
};

/**
 * Generated card art. We deliberately don't show third-party photos until a
 * licensed image source (e.g. Google Places Photos with attribution, or
 * owner-uploaded images) is connected.
 */
export function PlaceArt({ name, accent, category, className, size = "md" }: { name: string; accent?: string; category?: CategorySlug; className?: string; size?: "sm" | "md" | "lg" }) {
  const emoji = categoryBySlug(category)?.emoji ?? "📍";
  const initials = name
    .replace(/\(.*\)/, "")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();
  return (
    <div className={cn("relative overflow-hidden bg-gradient-to-br", ACCENTS[accent ?? "violet"] ?? ACCENTS.violet, className)} aria-hidden>
      <div className="absolute -right-6 -top-6 size-28 rounded-full bg-white/10 blur-2xl" />
      <div className="absolute -bottom-10 -left-6 size-32 rounded-full bg-cyan-400/10 blur-2xl" />
      <svg className="absolute inset-0 h-full w-full opacity-[0.12]" preserveAspectRatio="none">
        <defs>
          <pattern id="grid" width="22" height="22" patternUnits="userSpaceOnUse">
            <path d="M22 0H0V22" fill="none" stroke="white" strokeWidth="0.6" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#grid)" />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">
        <span className={cn("font-display font-bold tracking-tight text-white/85 drop-shadow", size === "lg" ? "text-6xl" : size === "sm" ? "text-lg" : "text-3xl")}>{initials}</span>
      </div>
      <span className={cn("absolute bottom-2 right-2", size === "sm" ? "text-sm" : "text-xl")}>{emoji}</span>
    </div>
  );
}
