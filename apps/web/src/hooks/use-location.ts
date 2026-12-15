"use client";
import { useCallback, useEffect, useState } from "react";
import { NEIGHBOURHOODS, haversineKm, isInBengaluruRegion } from "@snehita/shared";

const KEY = "snehita-nb";

export interface UserLocation {
  neighbourhood: string; // slug
  lat?: number;
  lng?: number;
  source: "manual" | "gps" | "default";
}

/**
 * The user's area. Stored only on this device. Precise GPS coordinates are
 * used for distance sorting in-session and are never sent anywhere except
 * our own /api/places endpoint (never stored server-side).
 */
export function useUserLocation() {
  const [loc, setLoc] = useState<UserLocation>({ neighbourhood: "indiranagar", source: "default" });
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(KEY);
      if (saved && NEIGHBOURHOODS.some((n) => n.slug === saved)) setLoc({ neighbourhood: saved, source: "manual" });
    } catch {}
  }, []);

  const setNeighbourhood = useCallback((slug: string) => {
    setLoc({ neighbourhood: slug, source: "manual" });
    try {
      localStorage.setItem(KEY, slug);
    } catch {}
    window.dispatchEvent(new CustomEvent("snehita:nb", { detail: slug }));
  }, []);

  useEffect(() => {
    const on = (e: Event) => setLoc((l) => ({ ...l, neighbourhood: (e as CustomEvent).detail, source: "manual", lat: undefined, lng: undefined }));
    window.addEventListener("snehita:nb", on);
    return () => window.removeEventListener("snehita:nb", on);
  }, []);

  const locate = useCallback(() => {
    if (!navigator.geolocation) return setError("Location isn't available in this browser.");
    setLocating(true);
    setError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        const p = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        if (!isInBengaluruRegion(p)) {
          setError("You seem to be outside Bengaluru, so we kept your chosen area.");
          return;
        }
        const nearest = NEIGHBOURHOODS.reduce((a, b) => (haversineKm(p, b) < haversineKm(p, a) ? b : a));
        setLoc({ neighbourhood: nearest.slug, ...p, source: "gps" });
        try {
          localStorage.setItem(KEY, nearest.slug);
        } catch {}
      },
      (err) => {
        setLocating(false);
        setError(err.code === err.PERMISSION_DENIED ? "Location permission denied. Pick your area instead." : "Couldn't get your location.");
      },
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 5 * 60_000 },
    );
  }, []);

  return { loc, setNeighbourhood, locate, locating, error };
}
