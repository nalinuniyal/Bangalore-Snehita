"use client";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { Bot, Search } from "lucide-react";
import { cn } from "@/lib/cn";
import { track } from "./analytics";

interface Suggestion {
  slug: string;
  name: string;
  neighbourhood: string;
  matchedItems: string[];
}

/** AI-powered search: autocomplete from our place DB, Enter to search, or hand the question to Snehita. */
export function SearchBar({ initial = "", autoFocus, className }: { initial?: string; autoFocus?: boolean; className?: string }) {
  const router = useRouter();
  const [q, setQ] = useState(initial);
  const [items, setItems] = useState<Suggestion[]>([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const listId = useId();
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    clearTimeout(timer.current);
    if (q.trim().length < 2) {
      setItems([]);
      return;
    }
    timer.current = setTimeout(async () => {
      try {
        const r = await fetch(`/api/places?q=${encodeURIComponent(q)}&limit=6`);
        if (r.ok) setItems((await r.json()).results);
      } catch {}
    }, 180);
    return () => clearTimeout(timer.current);
  }, [q]);

  const looksLikeQuestion = /\?|^(what|where|which|how|should|when|suggest|plan|find|is|can)\b/i.test(q.trim());
  const go = (target: "search" | "ai") => {
    const v = q.trim();
    if (!v) return;
    track("search", { target, length: v.length });
    router.push(target === "ai" ? `/ai?q=${encodeURIComponent(v)}` : `/explore?q=${encodeURIComponent(v)}`);
  };

  return (
    <div className={cn("relative", className)}>
      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          if (active >= 0 && items[active]) router.push(`/place/${items[active].slug}`);
          else go(looksLikeQuestion ? "ai" : "search");
        }}
        className="glass flex items-center gap-2 rounded-2xl p-1.5 pl-4 focus-within:shadow-glow"
      >
        <Search className="size-5 shrink-0 text-subtle" aria-hidden />
        <input
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setOpen(true);
            setActive(-1);
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 150)}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") setActive((a) => Math.min(items.length - 1, a + 1));
            if (e.key === "ArrowUp") setActive((a) => Math.max(-1, a - 1));
            if (e.key === "Escape") setOpen(false);
          }}
          autoFocus={autoFocus}
          placeholder="Search anything: best dosa, quiet cafe in HSR, beer at Toit…"
          aria-label="Search Bangalore"
          role="combobox"
          aria-expanded={open && items.length > 0}
          aria-controls={listId}
          aria-autocomplete="list"
          className="min-w-0 flex-1 bg-transparent py-2 text-[15px] text-fg outline-none placeholder:text-subtle"
        />
        <button type="button" onClick={() => go("ai")} className="focus-ring btn-primary inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-medium" aria-label="Ask Snehita AI">
          <Bot className="size-4" /> <span className="hidden sm:inline">Ask</span>
        </button>
      </form>
      {open && items.length > 0 && (
        <ul id={listId} role="listbox" className="glass absolute inset-x-0 top-full z-30 mt-2 overflow-hidden rounded-2xl p-1.5">
          {items.map((s, i) => (
            <li key={s.slug} role="option" aria-selected={i === active}>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => router.push(`/place/${s.slug}`)}
                className={cn("flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left text-sm", i === active ? "bg-purple-soft" : "hover:bg-surface-strong")}
              >
                <span className="font-medium text-fg">{s.name}</span>
                <span className="truncate text-xs text-subtle">{s.matchedItems[0] ? `${s.matchedItems[0]} · ` : ""}{s.neighbourhood.replace(/-/g, " ")}</span>
              </button>
            </li>
          ))}
          <li>
            <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => go("ai")} className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm text-cyan hover:bg-surface-strong">
              <Bot className="size-4" /> Ask Snehita: “{q}”
            </button>
          </li>
        </ul>
      )}
    </div>
  );
}
