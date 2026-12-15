import type { Business, Neighbourhood, VerificationStatus } from "@snehita/shared";

export interface VerificationLog {
  id: string;
  entityType: string;
  entityId: string;
  entityName?: string;
  from: VerificationStatus | null;
  to: VerificationStatus;
  note?: string;
  actor: string;
  at: string;
}

export interface AuditEntry {
  id: string;
  actor: string;
  action: string;
  entityType: string;
  entityId: string;
  at: string;
}

export interface ReportItem {
  id: string;
  entityType: string;
  entityId: string;
  reason: string;
  details?: string;
  status: "open" | "reviewing" | "resolved" | "dismissed";
  at: string;
}

export interface BusinessInput {
  slug: string;
  name: string;
  categories: string[];
  neighbourhood: string;
  address: string;
  lat: number;
  lng: number;
  phone?: string;
  website?: string;
  priceLevel: number;
  cuisines: string[];
  ambience: string[];
  servesAlcohol: boolean;
  shortDescription: string;
  whyVisit: string;
  bestTimeToVisit?: string;
  parking?: string;
  sourceLabel: string;
  sourceUrl?: string;
}

export interface Actor {
  id: string;
  name: string;
}

/**
 * Storage abstraction. `SupabaseRepository` is the production
 * implementation; `DemoRepository` serves the bundled, clearly-labelled demo
 * data when Supabase is not configured. Screens never know which one is live.
 */
export interface Repository {
  readonly mode: "supabase" | "demo";
  listNeighbourhoods(): Promise<Neighbourhood[]>;
  listBusinesses(opts?: { includeUnpublished?: boolean }): Promise<Business[]>;
  getBusiness(slug: string, opts?: { includeUnpublished?: boolean }): Promise<Business | null>;
  getBusinessById(id: string): Promise<Business | null>;
  upsertBusiness(input: BusinessInput, actor: Actor, id?: string): Promise<Business>;
  transitionStatus(id: string, to: VerificationStatus, actor: Actor, note?: string): Promise<Business>;
  listVerificationLogs(limit?: number): Promise<VerificationLog[]>;
  listAudit(limit?: number): Promise<AuditEntry[]>;
  listReports(): Promise<ReportItem[]>;
  createReport(r: Omit<ReportItem, "id" | "status" | "at">, reporterId?: string): Promise<void>;
  setReportStatus(id: string, status: ReportItem["status"], actor: Actor): Promise<void>;
}
