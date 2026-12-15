import type { Metadata } from "next";
import Link from "next/link";
import { Bot, CalendarRange } from "lucide-react";
import { SavedList } from "@/components/saved-list";
import { Badge, ButtonLink, Card, SectionHeader } from "@/components/ui/primitives";

export const metadata: Metadata = { title: "My plans" };

const PLAN_PROMPTS = [
  "Suggest a 5-hour Bangalore exploration plan",
  "Suggest a date plan under ₹2,000",
  "Plan a rainy afternoon in Indiranagar",
  "Plan a heritage breakfast morning in Basavanagudi",
];

export default function PlansPage() {
  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-8">
      <div>
        <h1 className="font-display text-3xl font-bold tracking-tight">
          My <span className="text-gradient">plans</span>
        </h1>
        <p className="text-sm text-muted">Saved places and itineraries in one spot.</p>
      </div>
      <section>
        <SectionHeader title="Saved places" />
        <SavedList />
      </section>
      <section>
        <SectionHeader
          title={
            <span className="inline-flex items-center gap-2">
              <CalendarRange className="size-4 text-cyan" /> Itineraries
            </span>
          }
          action={<Badge tone="purple">Editable itineraries in Phase 2</Badge>}
        />
        <Card className="flex flex-col gap-4 p-5">
          <p className="text-sm text-muted">
            Snehita can already sketch an ordered plan in chat. Saving, editing and sharing itineraries (with stops, travel times and costs) is the next release. The database tables
            (<code className="text-cyan">itineraries</code>, <code className="text-cyan">itinerary_stops</code>) are ready.
          </p>
          <div className="flex flex-wrap gap-2">
            {PLAN_PROMPTS.map((p) => (
              <Link key={p} href={`/ai?q=${encodeURIComponent(p)}`} className="focus-ring rounded-full border border-line px-3 py-1.5 text-sm text-muted hover:border-purple/50 hover:text-fg">
                {p}
              </Link>
            ))}
          </div>
          <ButtonLink href="/ai" className="self-start">
            <Bot className="size-4" /> Plan with Snehita
          </ButtonLink>
        </Card>
      </section>
    </div>
  );
}
