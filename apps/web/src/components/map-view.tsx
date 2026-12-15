"use client";
import { useEffect, useRef } from "react";
import "leaflet/dist/leaflet.css";
import { BRAND } from "@snehita/shared";

export interface MapPoint {
  slug?: string;
  name: string;
  lat: number;
  lng: number;
  subtitle?: string;
  highlight?: boolean;
}

/**
 * Interactive map using Leaflet + OpenStreetMap tiles (attribution required,
 * light usage only). Swap the tile layer for Google Maps when
 * NEXT_PUBLIC_GOOGLE_MAPS_BROWSER_KEY is configured and licensed.
 */
export function MapView({ points, className = "h-[420px]", zoom, polyline }: { points: MapPoint[]; className?: string; zoom?: number; polyline?: [number, number][] }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let map: import("leaflet").Map | undefined;
    let cancelled = false;
    (async () => {
      const L = (await import("leaflet")).default;
      if (cancelled || !ref.current) return;
      map = L.map(ref.current, { zoomControl: true, attributionControl: true, scrollWheelZoom: false });
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      }).addTo(map);
      const icon = (hl?: boolean) =>
        L.divIcon({
          className: "",
          html: `<div style="width:${hl ? 20 : 14}px;height:${hl ? 20 : 14}px;border-radius:999px;background:linear-gradient(135deg,#8b5cf6,#22d3ee);border:2px solid white;box-shadow:0 0 0 4px rgba(139,92,246,.25)"></div>`,
          iconSize: [hl ? 20 : 14, hl ? 20 : 14],
          iconAnchor: [hl ? 10 : 7, hl ? 10 : 7],
        });
      const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
      const bounds: [number, number][] = [];
      for (const p of points) {
        const m = L.marker([p.lat, p.lng], { icon: icon(p.highlight), title: p.name }).addTo(map);
        const link = p.slug ? `<a href="/place/${encodeURIComponent(p.slug)}" style="color:#22d3ee">Open →</a>` : "";
        m.bindPopup(`<strong>${esc(p.name)}</strong>${p.subtitle ? `<br/><span style="opacity:.7">${esc(p.subtitle)}</span>` : ""}<br/>${link}`);
        bounds.push([p.lat, p.lng]);
      }
      if (polyline?.length) {
        L.polyline(polyline, { color: "#8b5cf6", weight: 5, opacity: 0.85 }).addTo(map);
        bounds.push(...polyline);
      }
      if (bounds.length > 1) map.fitBounds(bounds, { padding: [30, 30], maxZoom: 15 });
      else if (bounds.length === 1) map.setView(bounds[0], zoom ?? 15);
      else map.setView([BRAND.cityCenter.lat, BRAND.cityCenter.lng], 12);
    })();
    return () => {
      cancelled = true;
      map?.remove();
    };
  }, [points, zoom, polyline]);
  return <div ref={ref} className={`w-full overflow-hidden rounded-2xl border border-line ${className}`} role="region" aria-label="Map" />;
}
