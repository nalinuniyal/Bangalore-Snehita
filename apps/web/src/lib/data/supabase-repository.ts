import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { canTransition, type Business, type BusinessHours, type CategorySlug, type InsiderTip, type MenuItem, type Neighbourhood, type VerificationStatus } from "@snehita/shared";
import type { Actor, AuditEntry, BusinessInput, ReportItem, Repository, VerificationLog } from "./repository";
import { cached } from "../cache";

const BUSINESS_SELECT = `
  id, slug, name, address, lat, lng, phone, website, price_level, approx_cost_for_two, cuisines, ambience,
  diet_veg, diet_non_veg, diet_vegan_options, serves_alcohol, short_description, why_visit, signature_experiences,
  best_time_to_visit, crowd_insights, parking, metro_station, metro_note, hours_verified,
  rating_value, rating_count, rating_source, rating_retrieved_at, status, last_verified_at, is_demo, accent,
  neighbourhood:neighbourhoods(slug),
  categories:business_category_links(category:business_categories(slug)),
  hours:business_hours(day, open_time, close_time),
  menus(id, items:menu_items(*)),
  tips:business_insider_tips(id, kind, body, provenance, status, upvotes),
  sources:business_sources(retrieved_at, source:content_sources(label, url, kind))
`;

/* eslint-disable @typescript-eslint/no-explicit-any */
function mapBusiness(r: any): Business {
  const menu: MenuItem[] = (r.menus ?? []).flatMap((m: any) =>
    (m.items ?? [])
      .filter((i: any) => i.available !== false)
      .map(
        (i: any): MenuItem => ({
          id: i.id,
          name: i.name,
          section: i.section,
          description: i.description ?? undefined,
          price: i.price_inr,
          isVeg: i.is_veg,
          isVegan: i.is_vegan ?? undefined,
          isAlcoholic: i.is_alcoholic,
          isSignature: i.is_signature,
          tasteTags: i.taste_tags ?? [],
          beerProfiles: i.beer_profiles?.length ? i.beer_profiles : undefined,
          goodFor: i.good_for ?? [],
          verified: i.verified,
        }),
      ),
  );
  const tips: InsiderTip[] = (r.tips ?? [])
    .filter((t: any) => t.status === "published" || t.provenance === "demo")
    .map((t: any) => ({ id: t.id, businessId: r.id, kind: t.kind, text: t.body, provenance: t.provenance, upvotes: t.upvotes }));
  const hours: BusinessHours[] = (r.hours ?? []).map((h: any) => ({ day: h.day, open: h.open_time.slice(0, 5), close: h.close_time.slice(0, 5) }));
  return {
    id: r.id,
    slug: r.slug,
    name: r.name,
    categories: (r.categories ?? []).map((c: any) => c.category?.slug).filter(Boolean) as CategorySlug[],
    neighbourhood: r.neighbourhood?.slug ?? "",
    address: r.address,
    lat: r.lat,
    lng: r.lng,
    phone: r.phone ?? undefined,
    website: r.website ?? undefined,
    priceLevel: r.price_level,
    approxCostForTwo: r.approx_cost_for_two ?? undefined,
    cuisines: r.cuisines ?? [],
    ambience: r.ambience ?? [],
    dietary: { veg: r.diet_veg, nonVeg: r.diet_non_veg, veganOptions: r.diet_vegan_options },
    servesAlcohol: r.serves_alcohol,
    shortDescription: r.short_description,
    whyVisit: r.why_visit,
    signatureExperiences: r.signature_experiences ?? [],
    bestTimeToVisit: r.best_time_to_visit ?? undefined,
    crowdInsights: r.crowd_insights ?? undefined,
    parking: r.parking ?? undefined,
    metro: r.metro_station ? { station: r.metro_station, note: r.metro_note ?? undefined } : undefined,
    hours,
    hoursVerified: r.hours_verified,
    menu,
    tips,
    rating: r.rating_value != null ? { value: Number(r.rating_value), count: r.rating_count ?? undefined, source: r.rating_source, retrievedAt: r.rating_retrieved_at } : undefined,
    status: r.status,
    lastVerifiedAt: r.last_verified_at,
    sources: (r.sources ?? []).map((s: any) => ({ label: s.source?.label, url: s.source?.url ?? undefined, kind: s.source?.kind, retrievedAt: s.retrieved_at ?? undefined })),
    isDemo: r.is_demo,
    accent: r.accent ?? undefined,
  };
}

export class SupabaseRepository implements Repository {
  readonly mode = "supabase" as const;
  /** `client` acts as the current user, so RLS decides what is visible/writable. */
  constructor(private client: SupabaseClient) {}

  async listNeighbourhoods(): Promise<Neighbourhood[]> {
    return cached("nb", 5 * 60_000, async () => {
      const { data, error } = await this.client.from("neighbourhoods").select("*").order("name");
      if (error) throw error;
      return (data ?? []).map((n: any) => ({
        id: n.id,
        slug: n.slug,
        name: n.name,
        nameKn: n.name_kn ?? undefined,
        lat: n.lat,
        lng: n.lng,
        tagline: n.tagline ?? "",
        description: n.description ?? "",
        vibes: n.vibes ?? [],
        metroStations: n.metro_stations ?? [],
        isDemo: n.is_demo,
      }));
    });
  }

  async listBusinesses(opts?: { includeUnpublished?: boolean }) {
    let q = this.client.from("businesses").select(BUSINESS_SELECT).order("name");
    if (!opts?.includeUnpublished) q = q.or("status.eq.published,and(is_demo.eq.true,status.not.in.(draft,expired))");
    const { data, error } = await q;
    if (error) throw error;
    return (data ?? []).map(mapBusiness);
  }

  async getBusiness(slug: string, opts?: { includeUnpublished?: boolean }) {
    let q = this.client.from("businesses").select(BUSINESS_SELECT).eq("slug", slug);
    if (!opts?.includeUnpublished) q = q.or("status.eq.published,and(is_demo.eq.true,status.not.in.(draft,expired))");
    const { data, error } = await q.maybeSingle();
    if (error) throw error;
    return data ? mapBusiness(data) : null;
  }

  async getBusinessById(id: string) {
    const { data, error } = await this.client.from("businesses").select(BUSINESS_SELECT).eq("id", id).maybeSingle();
    if (error) throw error;
    return data ? mapBusiness(data) : null;
  }

  async upsertBusiness(input: BusinessInput, actor: Actor, id?: string) {
    const { data: nb } = await this.client.from("neighbourhoods").select("id").eq("slug", input.neighbourhood).single();
    if (!nb) throw new Error("Unknown neighbourhood");
    const row = {
      slug: input.slug,
      name: input.name,
      neighbourhood_id: nb.id,
      address: input.address,
      location: `SRID=4326;POINT(${input.lng} ${input.lat})`,
      phone: input.phone || null,
      website: input.website || null,
      price_level: input.priceLevel,
      cuisines: input.cuisines,
      ambience: input.ambience,
      serves_alcohol: input.servesAlcohol,
      short_description: input.shortDescription,
      why_visit: input.whyVisit,
      best_time_to_visit: input.bestTimeToVisit || null,
      parking: input.parking || null,
    };
    let bizId = id;
    if (id) {
      const { data: cur } = await this.client.from("businesses").select("status").eq("id", id).single();
      const status = cur && ["verified", "published"].includes(cur.status) ? "review" : cur?.status;
      const { error } = await this.client.from("businesses").update({ ...row, status }).eq("id", id);
      if (error) throw error;
    } else {
      const { data, error } = await this.client.from("businesses").insert({ ...row, status: "draft", created_by: actor.id }).select("id").single();
      if (error) throw error;
      bizId = data.id;
    }
    // categories
    const { data: cats } = await this.client.from("business_categories").select("id, slug").in("slug", input.categories);
    await this.client.from("business_category_links").delete().eq("business_id", bizId!);
    if (cats?.length) await this.client.from("business_category_links").insert(cats.map((c) => ({ business_id: bizId, category_id: c.id })));
    // source attribution
    const { data: src, error: srcErr } = await this.client
      .from("content_sources")
      .insert({ label: input.sourceLabel, url: input.sourceUrl || null, kind: "editorial" })
      .select("id")
      .single();
    if (srcErr) throw srcErr;
    await this.client.from("business_sources").upsert({ business_id: bizId, source_id: src.id, retrieved_at: new Date().toISOString() });
    return (await this.getBusinessById(bizId!))!;
  }

  async transitionStatus(id: string, to: VerificationStatus, actor: Actor, note?: string) {
    const { data: cur, error } = await this.client.from("businesses").select("status").eq("id", id).single();
    if (error || !cur) throw new Error("Place not found");
    if (!canTransition(cur.status, to)) throw new Error(`Can't move from ${cur.status} to ${to}.`);
    const patch: Record<string, unknown> = { status: to };
    if (to === "verified") patch.last_verified_at = new Date().toISOString();
    const { error: upErr } = await this.client.from("businesses").update(patch).eq("id", id);
    if (upErr) throw upErr;
    await this.client.from("data_verification_logs").insert({ entity_type: "business", entity_id: id, from_status: cur.status, to_status: to, note, actor_id: actor.id });
    return (await this.getBusinessById(id))!;
  }

  async listVerificationLogs(limit = 50): Promise<VerificationLog[]> {
    const { data } = await this.client.from("data_verification_logs").select("*, actor:profiles(display_name)").order("created_at", { ascending: false }).limit(limit);
    return (data ?? []).map((l: any) => ({ id: String(l.id), entityType: l.entity_type, entityId: l.entity_id, from: l.from_status, to: l.to_status, note: l.note ?? undefined, actor: l.actor?.display_name ?? "staff", at: l.created_at }));
  }

  async listAudit(limit = 100): Promise<AuditEntry[]> {
    const { data } = await this.client.from("audit_logs").select("id, action, entity_type, entity_id, created_at, actor:profiles(display_name)").order("created_at", { ascending: false }).limit(limit);
    return (data ?? []).map((a: any) => ({ id: String(a.id), actor: a.actor?.display_name ?? "system", action: a.action, entityType: a.entity_type, entityId: a.entity_id, at: a.created_at }));
  }

  async listReports(): Promise<ReportItem[]> {
    const { data } = await this.client.from("reports").select("*").order("created_at", { ascending: false }).limit(200);
    return (data ?? []).map((r: any) => ({ id: r.id, entityType: r.entity_type, entityId: r.entity_id, reason: r.reason, details: r.details ?? undefined, status: r.status, at: r.created_at }));
  }

  async createReport(r: Omit<ReportItem, "id" | "status" | "at">, reporterId?: string) {
    const { error } = await this.client.from("reports").insert({ entity_type: r.entityType, entity_id: r.entityId, reason: r.reason, details: r.details, reporter_id: reporterId ?? null });
    if (error) throw error;
  }

  async setReportStatus(id: string, status: ReportItem["status"], actor: Actor) {
    const { error } = await this.client.from("reports").update({ status, resolved_by: actor.id }).eq("id", id);
    if (error) throw error;
  }
}
