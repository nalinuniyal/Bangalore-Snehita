"use client";
import { useActionState } from "react";
import { CATEGORIES, NEIGHBOURHOODS, type Business } from "@snehita/shared";
import { saveBusinessAction, type FormState } from "./actions";
import { Button, Card, Field, inputCls } from "@/components/ui/primitives";

export function BusinessForm({ b }: { b?: Business }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveBusinessAction, {});
  return (
    <form action={action} className="flex flex-col gap-4">
      {b && <input type="hidden" name="id" value={b.id} />}
      <Card className="grid gap-4 p-5 sm:grid-cols-2">
        <Field label="Name">
          <input name="name" required defaultValue={b?.name} className={inputCls} />
        </Field>
        <Field label="Slug" hint="Lowercase letters, numbers and dashes; used in the URL.">
          <input name="slug" required pattern="[a-z0-9\-]+" defaultValue={b?.slug} className={inputCls} />
        </Field>
        <Field label="Neighbourhood">
          <select name="neighbourhood" defaultValue={b?.neighbourhood ?? "indiranagar"} className={inputCls}>
            {NEIGHBOURHOODS.map((n) => (
              <option key={n.slug} value={n.slug} className="bg-elev">
                {n.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Price level">
          <select name="priceLevel" defaultValue={b?.priceLevel ?? 2} className={inputCls}>
            {[1, 2, 3, 4].map((p) => (
              <option key={p} value={p} className="bg-elev">
                {"₹".repeat(p)}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Address">
          <input name="address" required defaultValue={b?.address} className={inputCls} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Latitude">
            <input name="lat" required type="number" step="any" min={12.6} max={13.4} defaultValue={b?.lat} className={inputCls} />
          </Field>
          <Field label="Longitude">
            <input name="lng" required type="number" step="any" min={77.2} max={78} defaultValue={b?.lng} className={inputCls} />
          </Field>
        </div>
        <Field label="Phone (official)">
          <input name="phone" defaultValue={b?.phone} className={inputCls} />
        </Field>
        <Field label="Official website">
          <input name="website" type="url" defaultValue={b?.website} className={inputCls} placeholder="https://" />
        </Field>
      </Card>
      <Card className="flex flex-col gap-4 p-5">
        <fieldset>
          <legend className="mb-2 text-sm font-medium">Categories</legend>
          <div className="flex flex-wrap gap-2">
            {CATEGORIES.map((c) => (
              <label key={c.slug} className="flex items-center gap-1.5 rounded-full border border-line px-3 py-1.5 text-sm has-[:checked]:border-purple/60 has-[:checked]:bg-purple-soft">
                <input type="checkbox" name="categories" value={c.slug} defaultChecked={b?.categories.includes(c.slug)} className="accent-[var(--purple)]" />
                {c.emoji} {c.name}
              </label>
            ))}
          </div>
        </fieldset>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Cuisines" hint="Comma separated">
            <input name="cuisines" defaultValue={b?.cuisines.join(", ")} className={inputCls} />
          </Field>
          <Field label="Ambience" hint="Comma separated, e.g. quiet, outdoor, live jazz">
            <input name="ambience" defaultValue={b?.ambience.join(", ")} className={inputCls} />
          </Field>
        </div>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="servesAlcohol" defaultChecked={b?.servesAlcohol} className="accent-[var(--purple)]" /> Serves alcohol (21+ rules apply)
        </label>
        <Field label="Short description">
          <input name="shortDescription" required minLength={10} maxLength={300} defaultValue={b?.shortDescription} className={inputCls} />
        </Field>
        <Field label="Why should you visit?" hint="What makes this place special. Facts only, no hype.">
          <textarea name="whyVisit" required minLength={10} rows={4} defaultValue={b?.whyVisit} className={inputCls} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Best time to visit">
            <input name="bestTimeToVisit" defaultValue={b?.bestTimeToVisit} className={inputCls} />
          </Field>
          <Field label="Parking">
            <input name="parking" defaultValue={b?.parking} className={inputCls} />
          </Field>
        </div>
      </Card>
      <Card className="grid gap-4 p-5 sm:grid-cols-2">
        <Field label="Source (required)" hint="Where this information comes from, e.g. 'Official website, checked by phone'">
          <input name="sourceLabel" required minLength={2} className={inputCls} />
        </Field>
        <Field label="Source URL">
          <input name="sourceUrl" type="url" className={inputCls} placeholder="https://" />
        </Field>
      </Card>
      {state.error && (
        <p role="alert" className="rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger">
          {state.error}
        </p>
      )}
      {state.ok && (
        <p role="status" className="rounded-lg bg-success/10 px-3 py-2 text-sm text-success">
          {state.ok}
        </p>
      )}
      <Button type="submit" disabled={pending} className="self-start">
        {pending ? "Saving…" : b ? "Save changes" : "Create as draft"}
      </Button>
    </form>
  );
}
