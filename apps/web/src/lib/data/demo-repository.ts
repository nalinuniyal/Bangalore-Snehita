import { DEMO_BUSINESSES, NEIGHBOURHOODS, canTransition, type Business, type CategorySlug, type VerificationStatus } from "@snehita/shared";
import type { Actor, AuditEntry, BusinessInput, ReportItem, Repository, VerificationLog } from "./repository";

/**
 * In-memory repository backed by the shared demo data. Admin edits live only
 * in this server process (they reset on restart) - the admin UI says so.
 */
const state = globalThis as unknown as {
  __snehitaDemo?: { businesses: Business[]; logs: VerificationLog[]; audit: AuditEntry[]; reports: ReportItem[] };
};

function db() {
  if (!state.__snehitaDemo) {
    state.__snehitaDemo = {
      businesses: structuredClone(DEMO_BUSINESSES),
      logs: [],
      audit: [],
      reports: [],
    };
  }
  return state.__snehitaDemo;
}

const id = (p: string) => `${p}_${Math.random().toString(36).slice(2, 10)}`;

export class DemoRepository implements Repository {
  readonly mode = "demo" as const;

  async listNeighbourhoods() {
    return NEIGHBOURHOODS;
  }

  async listBusinesses(opts?: { includeUnpublished?: boolean }) {
    // Demo records are visible publicly (labelled), except ones an admin expired/drafted.
    return db().businesses.filter((b) => opts?.includeUnpublished || (b.isDemo ? !["expired", "draft"].includes(b.status) : b.status === "published"));
  }

  async getBusiness(slug: string, opts?: { includeUnpublished?: boolean }) {
    return (await this.listBusinesses(opts)).find((b) => b.slug === slug) ?? null;
  }

  async getBusinessById(bid: string) {
    return db().businesses.find((b) => b.id === bid) ?? null;
  }

  async upsertBusiness(input: BusinessInput, actor: Actor, existingId?: string) {
    const d = db();
    const existing = existingId ? d.businesses.find((b) => b.id === existingId) : undefined;
    if (!existing && d.businesses.some((b) => b.slug === input.slug)) throw new Error("A place with this slug already exists.");
    const base: Business = existing ?? {
      id: id("biz"),
      slug: input.slug,
      name: input.name,
      categories: [],
      neighbourhood: input.neighbourhood,
      address: input.address,
      lat: input.lat,
      lng: input.lng,
      priceLevel: 2,
      cuisines: [],
      ambience: [],
      dietary: { veg: true, nonVeg: true, veganOptions: false },
      servesAlcohol: false,
      shortDescription: "",
      whyVisit: "",
      signatureExperiences: [],
      hours: [],
      hoursVerified: false,
      menu: [],
      tips: [],
      status: "draft",
      lastVerifiedAt: null,
      sources: [],
      isDemo: false,
    };
    const next: Business = {
      ...base,
      slug: input.slug,
      name: input.name,
      categories: input.categories as CategorySlug[],
      neighbourhood: input.neighbourhood,
      address: input.address,
      lat: input.lat,
      lng: input.lng,
      phone: input.phone || undefined,
      website: input.website || undefined,
      priceLevel: Math.min(4, Math.max(1, input.priceLevel)) as Business["priceLevel"],
      cuisines: input.cuisines,
      ambience: input.ambience,
      servesAlcohol: input.servesAlcohol,
      shortDescription: input.shortDescription,
      whyVisit: input.whyVisit,
      bestTimeToVisit: input.bestTimeToVisit || undefined,
      parking: input.parking || undefined,
      sources: [{ label: input.sourceLabel, url: input.sourceUrl || undefined, kind: "editorial", retrievedAt: new Date().toISOString() }, ...base.sources.filter((s) => s.kind === "demo")],
      // Any edit to a verified/published record sends it back through review.
      status: existing && ["verified", "published"].includes(existing.status) ? "review" : base.status,
    };
    if (existing) Object.assign(existing, next);
    else d.businesses.unshift(next);
    d.audit.unshift({ id: id("aud"), actor: actor.name, action: existing ? "UPDATE" : "INSERT", entityType: "businesses", entityId: next.id, at: new Date().toISOString() });
    return next;
  }

  async transitionStatus(bid: string, to: VerificationStatus, actor: Actor, note?: string) {
    const d = db();
    const b = d.businesses.find((x) => x.id === bid);
    if (!b) throw new Error("Place not found");
    if (!canTransition(b.status, to)) throw new Error(`Can't move from ${b.status} to ${to}.`);
    d.logs.unshift({ id: id("log"), entityType: "business", entityId: b.id, entityName: b.name, from: b.status, to, note, actor: actor.name, at: new Date().toISOString() });
    b.status = to;
    if (to === "verified") b.lastVerifiedAt = new Date().toISOString();
    d.audit.unshift({ id: id("aud"), actor: actor.name, action: `STATUS:${to}`, entityType: "businesses", entityId: b.id, at: new Date().toISOString() });
    return b;
  }

  async listVerificationLogs(limit = 50) {
    return db().logs.slice(0, limit);
  }
  async listAudit(limit = 100) {
    return db().audit.slice(0, limit);
  }
  async listReports() {
    return db().reports;
  }
  async createReport(r: Omit<ReportItem, "id" | "status" | "at">) {
    db().reports.unshift({ ...r, id: id("rep"), status: "open", at: new Date().toISOString() });
  }
  async setReportStatus(rid: string, status: ReportItem["status"], actor: Actor) {
    const r = db().reports.find((x) => x.id === rid);
    if (r) r.status = status;
    db().audit.unshift({ id: id("aud"), actor: actor.name, action: `REPORT:${status}`, entityType: "reports", entityId: rid, at: new Date().toISOString() });
  }
}
