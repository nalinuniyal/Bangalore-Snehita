import type { LatLng } from "./types";

const R = 6371; // km

export function haversineKm(a: LatLng, b: LatLng): number {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/** Rough bounding box check for Bengaluru Urban (used for input validation). */
export function isInBengaluruRegion(p: LatLng): boolean {
  return p.lat > 12.6 && p.lat < 13.4 && p.lng > 77.2 && p.lng < 78.0;
}
