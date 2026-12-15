import { Badge, Card } from "@/components/ui/primitives";

const MODULES = [
  { name: "Menu management", phase: "Phase 2", body: "Edit menus and items with price verification and beer-style tagging. Tables menus / menu_items are live; edit them in Supabase Studio until this UI ships." },
  { name: "Local insider tips", phase: "Phase 2", body: "Approve community tips into published, with provenance. Table business_insider_tips already enforces review status via RLS." },
  { name: "Event management", phase: "Phase 2", body: "Events require a content source (enforced by a NOT NULL foreign key), so nothing fictional can be published." },
  { name: "Community moderation", phase: "Phase 3", body: "Posts, comments, reviews and reports queues with hide/restore and anti-spam rate limits." },
  { name: "AI knowledge management", phase: "Phase 2", body: "Snehita answers only from the catalogue via tools, so curating places, menus and tips here is the AI's knowledge base." },
];

export default function ContentAdmin() {
  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight">Menus, tips, events & community</h1>
        <p className="text-sm text-muted">The schema and security for these modules ship in Phase 1; the editing screens follow in the phases below.</p>
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        {MODULES.map((m) => (
          <Card key={m.name} className="p-5">
            <div className="mb-1 flex items-center justify-between">
              <p className="font-display font-semibold">{m.name}</p>
              <Badge tone="purple">{m.phase}</Badge>
            </div>
            <p className="text-sm text-muted">{m.body}</p>
          </Card>
        ))}
      </div>
    </div>
  );
}
