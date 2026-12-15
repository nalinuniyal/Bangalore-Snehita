import Link from "next/link";
import { notFound } from "next/navigation";
import { ExternalLink } from "lucide-react";
import { ALLOWED_TRANSITIONS, type VerificationStatus } from "@snehita/shared";
import { getRepository } from "@/lib/data";
import { StatusBadge } from "@/components/provenance";
import { Badge, Button, Card, inputCls } from "@/components/ui/primitives";
import { BusinessForm } from "../../business-form";
import { transitionAction } from "../../actions";

const LABEL: Record<VerificationStatus, string> = {
  draft: "Back to draft",
  review: "Send to review",
  verified: "Mark verified",
  published: "Publish",
  needs_refresh: "Flag: needs refresh",
  expired: "Expire",
};

export default async function EditBusiness({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ created?: string }> }) {
  const { id } = await params;
  const { created } = await searchParams;
  const repo = await getRepository();
  const b = await repo.getBusinessById(id);
  if (!b) notFound();
  const logs = (await repo.listVerificationLogs(200)).filter((l) => l.entityId === id);
  const next = ALLOWED_TRANSITIONS[b.status] as VerificationStatus[];
  return (
    <div className="flex max-w-4xl flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight">{b.name}</h1>
          <div className="mt-1 flex items-center gap-2">
            <StatusBadge value={b.status} />
            {b.isDemo && <Badge tone="warning">Demo seed</Badge>}
            <span className="text-xs text-subtle">Last verified: {b.lastVerifiedAt ? new Date(b.lastVerifiedAt).toLocaleString("en-IN") : "never"}</span>
          </div>
        </div>
        <Link href={`/place/${b.slug}`} className="inline-flex items-center gap-1 text-sm text-cyan hover:underline">
          View public page <ExternalLink className="size-3.5" />
        </Link>
      </div>
      {created && <p className="rounded-lg bg-success/10 px-3 py-2 text-sm text-success">Created as a draft. Send it to review when it&apos;s ready.</p>}

      <Card className="flex flex-col gap-3 p-5">
        <p className="text-sm font-medium">Verification workflow</p>
        <p className="text-xs text-subtle">Draft → Review → Verified → Published → Needs refresh / Expired. Every change is logged with who made it.</p>
        <form action={transitionAction} className="flex flex-wrap items-end gap-2">
          <input type="hidden" name="businessId" value={b.id} />
          <input name="note" placeholder="Note (e.g. 'Checked hours by phone')" className={inputCls + " max-w-sm flex-1"} maxLength={500} />
          {next.map((s) => (
            <Button key={s} name="to" value={s} variant={s === "published" || s === "verified" ? "primary" : "outline"}>
              {LABEL[s]}
            </Button>
          ))}
        </form>
        {logs.length > 0 && (
          <ul className="mt-2 flex flex-col gap-1 text-xs text-muted">
            {logs.map((l) => (
              <li key={l.id}>
                {new Date(l.at).toLocaleString("en-IN")}: {l.actor} moved {l.from ?? "–"} → {l.to}
                {l.note ? ` (“${l.note}”)` : ""}
              </li>
            ))}
          </ul>
        )}
      </Card>

      <BusinessForm b={b} />

      <Card className="p-5 text-sm">
        <p className="mb-2 font-medium">Menu ({b.menu.length} items)</p>
        {b.menu.length ? (
          <ul className="grid gap-1 sm:grid-cols-2">
            {b.menu.map((m) => (
              <li key={m.id} className="flex items-center justify-between rounded-lg border border-line px-3 py-1.5">
                <span>
                  {m.name} <span className="text-xs text-subtle">{m.section}</span>
                </span>
                {m.verified ? <Badge tone="cyan">Verified</Badge> : <Badge tone="warning">Unverified</Badge>}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-muted">No menu on record.</p>
        )}
        <p className="mt-3 text-xs text-subtle">Menu item editing ships with the menu manager (see Menus, tips, events). Until then, edit rows in Supabase Studio (menus / menu_items).</p>
      </Card>
    </div>
  );
}
