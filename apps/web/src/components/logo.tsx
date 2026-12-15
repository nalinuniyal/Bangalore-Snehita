import Link from "next/link";
import { BRAND } from "@snehita/shared";

export function LogoMark({ className = "size-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden>
      <defs>
        <linearGradient id="lg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#8b5cf6" />
          <stop offset="1" stopColor="#22d3ee" />
        </linearGradient>
      </defs>
      <path d="M32 6c-10.5 0-19 8.3-19 18.6C13 38.5 32 58 32 58s19-19.5 19-33.4C51 14.3 42.5 6 32 6z" fill="url(#lg)" />
      <circle cx="32" cy="25" r="8" fill="var(--bg)" />
      <path d="M28 25.2l2.8 2.8 5.4-5.6" stroke="#22d3ee" strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Logo({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="focus-ring flex items-center gap-2.5 rounded-lg">
      <LogoMark />
      <span className="leading-tight">
        <span className="block font-display text-[15px] font-bold tracking-tight">{BRAND.name}</span>
        <span className="block text-[11px] text-subtle">{BRAND.nameKn}</span>
      </span>
    </Link>
  );
}
