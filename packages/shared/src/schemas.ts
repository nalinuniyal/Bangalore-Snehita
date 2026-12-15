import { z } from "zod";

export const latLngSchema = z.object({ lat: z.number().min(-90).max(90), lng: z.number().min(-180).max(180) });

export const chatRequestSchema = z.object({
  messages: z
    .array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().min(1).max(4000) }))
    .min(1)
    .max(40),
  context: z
    .object({
      neighbourhood: z.string().max(60).optional(),
      lat: z.number().optional(),
      lng: z.number().optional(),
      budget: z.number().int().positive().max(1_000_000).optional(),
      preferences: z.record(z.string(), z.unknown()).optional(),
    })
    .optional(),
});

export const placeLocationSchema = z.union([
  z.object({ neighbourhood: z.string().min(2).max(60) }),
  z.object({ placeSlug: z.string().min(2).max(120) }),
  z.object({ lat: z.number(), lng: z.number(), label: z.string().max(120).optional() }),
]);

export const trafficRequestSchema = z.object({
  origin: placeLocationSchema,
  destination: placeLocationSchema,
  travelMode: z.enum(["DRIVE", "TWO_WHEELER"]).default("DRIVE"),
});

export const businessUpsertSchema = z.object({
  slug: z.string().regex(/^[a-z0-9-]+$/).min(2).max(120),
  name: z.string().min(2).max(160),
  categories: z.array(z.string()).min(1),
  neighbourhood: z.string().min(2),
  address: z.string().min(3).max(300),
  lat: z.number().min(12.6).max(13.4),
  lng: z.number().min(77.2).max(78),
  phone: z.string().max(30).optional().or(z.literal("")),
  website: z.string().url().optional().or(z.literal("")),
  priceLevel: z.number().int().min(1).max(4),
  cuisines: z.array(z.string()).default([]),
  ambience: z.array(z.string()).default([]),
  servesAlcohol: z.boolean().default(false),
  shortDescription: z.string().min(10).max(300),
  whyVisit: z.string().min(10).max(2000),
  bestTimeToVisit: z.string().max(300).optional(),
  parking: z.string().max(300).optional(),
  sourceLabel: z.string().min(2).max(200),
  sourceUrl: z.string().url().optional().or(z.literal("")),
});

export const statusTransitionSchema = z.object({
  businessId: z.string().min(1),
  to: z.enum(["draft", "review", "verified", "published", "needs_refresh", "expired"]),
  note: z.string().max(500).optional(),
});

/** Allowed verification workflow transitions: Draft -> Review -> Verified -> Published -> Needs refresh/Expired. */
export const ALLOWED_TRANSITIONS: Record<string, string[]> = {
  draft: ["review"],
  review: ["draft", "verified"],
  verified: ["review", "published"],
  published: ["needs_refresh", "expired"],
  needs_refresh: ["review", "expired"],
  expired: ["review"],
};

export function canTransition(from: string, to: string): boolean {
  return ALLOWED_TRANSITIONS[from]?.includes(to) ?? false;
}
