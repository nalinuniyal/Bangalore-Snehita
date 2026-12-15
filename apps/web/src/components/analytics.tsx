"use client";
import { useEffect } from "react";
import { usePathname } from "next/navigation";

/**
 * PostHog, loaded only when NEXT_PUBLIC_POSTHOG_KEY is set and the browser
 * isn't sending Do-Not-Track. No personal data is captured.
 */
export function Analytics() {
  const pathname = usePathname();
  useEffect(() => {
    const key = process.env.NEXT_PUBLIC_POSTHOG_KEY;
    if (!key || navigator.doNotTrack === "1") return;
    let cancelled = false;
    import("posthog-js").then(({ default: posthog }) => {
      if (cancelled) return;
      if (!(posthog as unknown as { __loaded?: boolean }).__loaded) {
        posthog.init(key, {
          api_host: process.env.NEXT_PUBLIC_POSTHOG_HOST || "https://us.i.posthog.com",
          capture_pageview: false,
          person_profiles: "identified_only",
          respect_dnt: true,
        });
      }
      posthog.capture("$pageview", { path: pathname });
    });
    return () => {
      cancelled = true;
    };
  }, [pathname]);
  return null;
}

export function track(event: string, props?: Record<string, unknown>) {
  if (!process.env.NEXT_PUBLIC_POSTHOG_KEY) return;
  import("posthog-js").then(({ default: posthog }) => {
    if ((posthog as unknown as { __loaded?: boolean }).__loaded) posthog.capture(event, props);
  });
}
