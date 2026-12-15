import type { Metadata } from "next";
import { CheckCircle2, CircleDashed, ExternalLink } from "lucide-react";
import { integrationStatus } from "@/lib/env";
import { Logo } from "@/components/logo";
import { Badge, ButtonLink, Card } from "@/components/ui/primitives";

export const metadata: Metadata = { title: "Integration setup" };
export const dynamic = "force-dynamic";

export default function SetupPage() {
  const items = integrationStatus();
  const ready = items.filter((i) => i.configured).length;
  return (
    <main id="main" className="mx-auto flex max-w-4xl flex-col gap-6 px-4 py-8">
      <div className="flex items-center justify-between">
        <Logo />
        <ButtonLink href="/home" variant="outline">
          Back to app
        </ButtonLink>
      </div>
      <div>
        <h1 className="font-display text-3xl font-bold tracking-tight">Integration setup</h1>
        <p className="mt-1 text-muted">
          {ready} of {items.length} integrations configured. Everything works without them in clearly-labelled fallback mode. Set the environment variables below in{" "}
          <code className="text-cyan">apps/web/.env.local</code> (local) or your Vercel project settings, then restart.
        </p>
      </div>
      <ul className="flex flex-col gap-3">
        {items.map((i) => (
          <li key={i.key}>
            <Card className="flex flex-col gap-3 p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="flex items-center gap-2 font-display text-lg font-semibold">
                  {i.configured ? <CheckCircle2 className="size-5 text-success" /> : <CircleDashed className="size-5 text-warning" />}
                  {i.name}
                </p>
                <div className="flex gap-2">
                  {i.required && <Badge tone="purple">Needed for production</Badge>}
                  <Badge tone={i.configured ? "success" : "warning"}>{i.configured ? "Configured" : "Not configured"}</Badge>
                </div>
              </div>
              <p className="text-sm text-muted">{i.purpose}</p>
              <div className="rounded-xl bg-surface-strong p-3 font-mono text-xs">
                {i.envVars.map((v) => (
                  <div key={v}>{v}</div>
                ))}
              </div>
              {!i.configured && (
                <p className="text-sm">
                  <span className="text-subtle">Until then: </span>
                  {i.fallback}
                </p>
              )}
              <a href={i.docsUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 self-start text-sm text-cyan hover:underline">
                Provider docs <ExternalLink className="size-3.5" />
              </a>
            </Card>
          </li>
        ))}
      </ul>
      <Card className="p-5 text-sm text-muted">
        <p className="mb-1 font-semibold text-fg">Security notes</p>
        <ul className="list-inside list-disc space-y-1">
          <li>Only variables prefixed NEXT_PUBLIC_ reach the browser. AI provider keys, the Google server key and Supabase service-role key stay on the server.</li>
          <li>Restrict the browser Maps key by HTTP referrer, and the server key by API (Routes API only).</li>
          <li>Health endpoint: <code className="text-cyan">/api/health</code> reports configured booleans, never secrets.</li>
        </ul>
      </Card>
    </main>
  );
}
