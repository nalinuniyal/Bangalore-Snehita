"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowUp, Bot, ChevronDown, RotateCcw, Sparkles, Wrench } from "lucide-react";
import type { ChatResponse } from "@snehita/shared";
import { neighbourhoodBySlug } from "@snehita/shared";
import { useUserLocation } from "@/hooks/use-location";
import { MarkdownLite } from "./markdown-lite";
import { JourneyCard } from "./journey-card";
import { ProvenanceBadge } from "./provenance";
import { Badge } from "./ui/primitives";
import { LocationPicker } from "./location-picker";
import { track } from "./analytics";
import { readLocalPrefs } from "@/lib/prefs";
import { cn } from "@/lib/cn";

interface Msg {
  role: "user" | "assistant";
  content: string;
  meta?: Omit<ChatResponse, "reply">;
  error?: boolean;
}

const ENGINE_LABEL: Record<string, string> = { xai: "Grok", gemini: "Gemini", groq: "Groq", anthropic: "Claude", offline: "offline mode" };
const STORE = "snehita-chat";
const SUGGESTED = [
  "Plan my evening",
  "Best places near me",
  "What is the best time to leave Whitefield for Indiranagar?",
  "Find hidden gems",
  "Where can I find the best dosa in Bangalore?",
  "Which beer should I try at Toit if I prefer light beer?",
  "I'm in Koramangala. I have three hours, it's raining and my budget is ₹1,000. What can I do?",
  "Suggest a date plan under ₹2,000",
  "What is happening in Bangalore this weekend?",
  "Find a peaceful cafe near me",
];

export function Chat({ initialQuery }: { initialQuery?: string }) {
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const { loc } = useUserLocation();
  const endRef = useRef<HTMLDivElement>(null);
  const sentInitial = useRef(false);

  useEffect(() => {
    if (initialQuery) return; // a new question from elsewhere starts a fresh chat
    try {
      const saved = sessionStorage.getItem(STORE);
      if (saved) setMsgs(JSON.parse(saved));
    } catch {}
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    try {
      sessionStorage.setItem(STORE, JSON.stringify(msgs.slice(-30)));
    } catch {}
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [msgs]);

  const send = useCallback(
    async (text: string) => {
      const content = text.trim();
      if (!content || busy) return;
      const history: Msg[] = [...msgs.filter((m) => !m.error), { role: "user", content }];
      setMsgs(history);
      setInput("");
      setBusy(true);
      track("ai_message", { length: content.length });
      try {
        const res = await fetch("/api/ai/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            messages: history.slice(-20).map((m) => ({ role: m.role, content: m.content })),
            context: (() => {
              const prefs = readLocalPrefs();
              // Preferences are only shared with the AI when the user opted in.
              return {
                neighbourhood: neighbourhoodBySlug(loc.neighbourhood)?.name,
                preferences: prefs.personalizeWithHistory
                  ? { diet: prefs.diet, budget: prefs.budget, cuisines: prefs.cuisines, travelModes: prefs.travelModes, is21PlusAndDrinks: prefs.drinksAlcohol }
                  : prefs.drinksAlcohol
                    ? { is21PlusAndDrinks: true }
                    : undefined,
              };
            })(),
          }),
        });
        if (res.status === 429) throw new Error("You're sending messages quickly. Give me a few seconds!");
        if (!res.ok) throw new Error("Something went wrong. Please try again.");
        const data = (await res.json()) as ChatResponse;
        const { reply, ...meta } = data;
        setMsgs((m) => [...m, { role: "assistant", content: reply, meta }]);
      } catch (e) {
        setMsgs((m) => [...m, { role: "assistant", content: e instanceof Error ? e.message : "Something went wrong.", error: true }]);
      } finally {
        setBusy(false);
      }
    },
    [busy, msgs, loc.neighbourhood],
  );

  useEffect(() => {
    if (initialQuery && !sentInitial.current) {
      sentInitial.current = true;
      window.history.replaceState(null, "", "/ai"); // don't resend on refresh
      send(initialQuery);
    }
  }, [initialQuery, send]);

  const empty = msgs.length === 0;

  return (
    <div className="mx-auto flex h-[calc(100dvh-11rem)] max-w-3xl flex-col lg:h-[calc(100dvh-4rem)]">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <div className="btn-primary grid size-10 place-items-center rounded-2xl shadow-glow">
            <Bot className="size-5 text-white" />
          </div>
          <div>
            <h1 className="font-display text-xl font-bold tracking-tight">Snehita AI</h1>
            <p className="text-xs text-muted">Your Bengaluru insider. Grounded in real data, honest about the rest.</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <LocationPicker />
          {!empty && (
            <button onClick={() => setMsgs([])} className="focus-ring inline-flex items-center gap-1 rounded-full border border-line px-3 py-1.5 text-xs text-muted hover:text-fg">
              <RotateCcw className="size-3.5" /> New chat
            </button>
          )}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto rounded-2xl pr-1" aria-live="polite">
        {empty ? (
          <div className="flex h-full flex-col items-center justify-center gap-5 py-8 text-center">
            <div className="relative">
              <div className="absolute inset-0 rounded-full bg-purple/30 blur-2xl" aria-hidden />
              <div className="btn-primary relative grid size-16 place-items-center rounded-3xl shadow-glow">
                <Sparkles className="size-7 text-white" />
              </div>
            </div>
            <div>
              <p className="font-display text-2xl font-semibold">Hey! What&apos;s the plan today?</p>
              <p className="mt-1 text-sm text-muted">Ask about places, food, traffic or plans. I&apos;ll remember context as we chat.</p>
            </div>
            <div className="flex max-w-2xl flex-wrap justify-center gap-2">
              {SUGGESTED.map((s) => (
                <button key={s} onClick={() => send(s)} className="focus-ring rounded-full border border-line bg-surface px-3 py-1.5 text-left text-sm text-muted transition hover:border-purple/50 hover:text-fg">
                  {s}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <ol className="flex flex-col gap-4 pb-4">
            {msgs.map((m, i) => (
              <li key={i} className={cn("flex animate-rise", m.role === "user" ? "justify-end" : "justify-start")}>
                {m.role === "user" ? (
                  <div className="max-w-[85%] rounded-2xl rounded-br-md bg-purple px-4 py-2.5 text-[14.5px] text-white">{m.content}</div>
                ) : (
                  <AssistantBubble m={m} onRetry={() => send(msgs[i - 1]?.content ?? "")} />
                )}
              </li>
            ))}
            {busy && (
              <li className="flex items-center gap-2 text-sm text-muted">
                <span className="flex gap-1">
                  <span className="size-2 rounded-full bg-purple pulse-dot" />
                  <span className="size-2 rounded-full bg-purple pulse-dot [animation-delay:200ms]" />
                  <span className="size-2 rounded-full bg-cyan pulse-dot [animation-delay:400ms]" />
                </span>
                Snehita is checking places, menus and traffic…
              </li>
            )}
          </ol>
        )}
        <div ref={endRef} />
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          send(input);
        }}
        className="glass mt-3 flex items-end gap-2 rounded-2xl p-2 focus-within:shadow-glow"
      >
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              send(input);
            }
          }}
          rows={1}
          maxLength={2000}
          placeholder="Ask Snehita… e.g. “Where can I go tonight with friends in Indiranagar?”"
          aria-label="Message Snehita"
          className="max-h-40 min-h-[44px] flex-1 resize-none bg-transparent px-3 py-2.5 text-[15px] text-fg outline-none placeholder:text-subtle"
        />
        <button type="submit" disabled={busy || !input.trim()} aria-label="Send" className="focus-ring btn-primary grid size-11 shrink-0 place-items-center rounded-xl disabled:opacity-40">
          <ArrowUp className="size-5" />
        </button>
      </form>
      <p className="mt-2 text-center text-[11px] text-subtle">Snehita can make mistakes. Check hours and prices before you go.</p>
    </div>
  );
}

function AssistantBubble({ m, onRetry }: { m: Msg; onRetry: () => void }) {
  const [showTools, setShowTools] = useState(false);
  return (
    <div className={cn("glass max-w-[92%] rounded-2xl rounded-bl-md px-4 py-3", m.error && "border-danger/40")}>
      {m.meta?.notice && <p className="mb-2 rounded-lg bg-warning/10 px-2.5 py-1.5 text-xs text-warning">{m.meta.notice}</p>}
      <MarkdownLite text={m.content} />
      {m.error && (
        <button onClick={onRetry} className="mt-2 inline-flex items-center gap-1 text-xs text-cyan hover:underline">
          <RotateCcw className="size-3" /> Try again
        </button>
      )}
      {m.meta?.journey && (
        <div className="mt-3 rounded-xl border border-line p-3">
          <JourneyCard j={m.meta.journey} compact />
        </div>
      )}
      {m.meta?.places && m.meta.places.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-2">
          {m.meta.places.map((p) => (
            <Link key={p.slug} href={`/place/${p.slug}`} className="focus-ring inline-flex items-center gap-1.5 rounded-full border border-purple/30 bg-purple-soft px-3 py-1 text-sm hover:border-purple/60">
              {p.name}
              {p.isDemo && <Badge tone="warning">Demo</Badge>}
            </Link>
          ))}
        </div>
      )}
      {m.meta && m.meta.traces.length > 0 && (
        <div className="mt-3 border-t border-line pt-2">
          <button onClick={() => setShowTools((s) => !s)} aria-expanded={showTools} className="inline-flex items-center gap-1.5 text-xs text-subtle hover:text-fg">
            <Wrench className="size-3" /> {m.meta.traces.length} data lookup{m.meta.traces.length > 1 ? "s" : ""} · {ENGINE_LABEL[m.meta.engine] ?? "offline mode"}
            <ChevronDown className={cn("size-3 transition", showTools && "rotate-180")} />
          </button>
          {showTools && (
            <ul className="mt-2 flex flex-col gap-1.5">
              {m.meta.traces.map((t, i) => (
                <li key={i} className="flex items-center justify-between gap-2 text-xs text-muted">
                  <span>
                    <code className="text-cyan">{t.tool}</code> · {t.summary}
                  </span>
                  <ProvenanceBadge value={t.provenance} />
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
