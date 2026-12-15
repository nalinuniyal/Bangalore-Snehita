"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { businessUpsertSchema, statusTransitionSchema } from "@snehita/shared";
import { requireStaff } from "@/lib/admin";
import { getRepository } from "@/lib/data";
import { log } from "@/lib/log";

export type FormState = { error?: string; ok?: string };

const list = (v: FormDataEntryValue | null) =>
  String(v ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

export async function saveBusinessAction(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireStaff("editor");
  const raw = {
    slug: String(form.get("slug") ?? "").trim(),
    name: String(form.get("name") ?? "").trim(),
    categories: form.getAll("categories").map(String),
    neighbourhood: String(form.get("neighbourhood") ?? ""),
    address: String(form.get("address") ?? "").trim(),
    lat: Number(form.get("lat")),
    lng: Number(form.get("lng")),
    phone: String(form.get("phone") ?? "").trim(),
    website: String(form.get("website") ?? "").trim(),
    priceLevel: Number(form.get("priceLevel")),
    cuisines: list(form.get("cuisines")),
    ambience: list(form.get("ambience")),
    servesAlcohol: form.get("servesAlcohol") === "on",
    shortDescription: String(form.get("shortDescription") ?? "").trim(),
    whyVisit: String(form.get("whyVisit") ?? "").trim(),
    bestTimeToVisit: String(form.get("bestTimeToVisit") ?? "").trim() || undefined,
    parking: String(form.get("parking") ?? "").trim() || undefined,
    sourceLabel: String(form.get("sourceLabel") ?? "").trim(),
    sourceUrl: String(form.get("sourceUrl") ?? "").trim(),
  };
  const parsed = businessUpsertSchema.safeParse(raw);
  if (!parsed.success) {
    const i = parsed.error.issues[0];
    return { error: `${i.path.join(".") || "Form"}: ${i.message}` };
  }
  const id = String(form.get("id") ?? "") || undefined;
  try {
    const repo = await getRepository();
    const saved = await repo.upsertBusiness(parsed.data, { id: user.id, name: user.displayName }, id);
    log("info", "admin.business_saved", { id: saved.id, by: user.id });
    revalidatePath("/admin/businesses");
    if (!id) redirect(`/admin/businesses/${saved.id}?created=1`);
    return { ok: "Saved. Edits to verified or published places go back to review." };
  } catch (e) {
    if (e && typeof e === "object" && "digest" in e) throw e; // let redirect() through
    return { error: e instanceof Error ? e.message : "Couldn't save" };
  }
}

export async function transitionAction(form: FormData) {
  const user = await requireStaff("editor");
  const parsed = statusTransitionSchema.safeParse({ businessId: form.get("businessId"), to: form.get("to"), note: form.get("note") || undefined });
  if (!parsed.success) return;
  const repo = await getRepository();
  await repo.transitionStatus(parsed.data.businessId, parsed.data.to, { id: user.id, name: user.displayName }, parsed.data.note);
  revalidatePath("/admin", "layout");
  revalidatePath(`/place`, "layout");
}

export async function reportStatusAction(form: FormData) {
  const user = await requireStaff("moderator");
  const status = String(form.get("status"));
  if (!["open", "reviewing", "resolved", "dismissed"].includes(status)) return;
  await (await getRepository()).setReportStatus(String(form.get("id")), status as "resolved", { id: user.id, name: user.displayName });
  revalidatePath("/admin/reports");
}
