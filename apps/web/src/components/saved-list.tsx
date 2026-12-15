"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Bookmark, Trash2 } from "lucide-react";
import { listSaved, toggleSaved, type SavedRef } from "@/lib/saved";
import { ButtonLink, Card, EmptyState, Skeleton } from "./ui/primitives";

export function SavedList() {
  const [state, setState] = useState<{ items: SavedRef[]; synced: boolean } | null>(null);
  const load = () => listSaved().then(setState).catch(() => setState({ items: [], synced: false }));
  useEffect(() => {
    load();
  }, []);
  if (!state) return <Skeleton className="h-40" />;
  if (!state.items.length)
    return <EmptyState icon={<Bookmark className="size-6 text-purple" />} title="No saved places yet" body="Tap Save on any place and it'll show up here." action={<ButtonLink href="/explore">Find places</ButtonLink>} />;
  return (
    <div className="flex flex-col gap-2">
      <p className="text-xs text-subtle">{state.synced ? "Synced to your account." : "Saved on this device only. Sign in to keep them across devices."}</p>
      <ul className="grid gap-2 sm:grid-cols-2">
        {state.items.map((i) => (
          <li key={i.slug}>
            <Card className="flex items-center justify-between gap-3 p-3">
              <Link href={`/place/${i.slug}`} className="focus-ring min-w-0 rounded">
                <p className="truncate font-medium">{i.name}</p>
                <p className="text-xs text-subtle">Saved {new Date(i.savedAt).toLocaleDateString("en-IN", { dateStyle: "medium" })}</p>
              </Link>
              <button
                onClick={async () => {
                  await toggleSaved({ id: i.id, slug: i.slug, name: i.name });
                  load();
                }}
                className="focus-ring grid size-9 shrink-0 place-items-center rounded-lg text-subtle hover:text-danger"
                aria-label={`Remove ${i.name}`}
              >
                <Trash2 className="size-4" />
              </button>
            </Card>
          </li>
        ))}
      </ul>
    </div>
  );
}
