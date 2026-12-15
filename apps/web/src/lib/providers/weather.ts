import "server-only";
import type { LatLng, WeatherSnapshot } from "@snehita/shared";
import { BRAND } from "@snehita/shared";
import { env } from "../env";
import { cached, fetchWithTimeout, withRetry } from "../cache";
import { log } from "../log";

/** WMO weather codes -> label/icon (https://open-meteo.com/en/docs). */
function describe(code: number, isDay: boolean): Pick<WeatherSnapshot, "condition" | "icon" | "isRaining"> {
  if (code === 0) return { condition: isDay ? "Clear sky" : "Clear night", icon: isDay ? "sun" : "moon", isRaining: false };
  if (code <= 3) return { condition: code === 1 ? "Mostly clear" : code === 2 ? "Partly cloudy" : "Overcast", icon: "cloud", isRaining: false };
  if (code === 45 || code === 48) return { condition: "Foggy", icon: "fog", isRaining: false };
  if (code >= 51 && code <= 67) return { condition: code >= 61 ? "Rain" : "Drizzle", icon: "rain", isRaining: true };
  if (code >= 80 && code <= 82) return { condition: "Rain showers", icon: "rain", isRaining: true };
  if (code >= 95) return { condition: "Thunderstorm", icon: "storm", isRaining: true };
  return { condition: "Unsettled", icon: "cloud", isRaining: false };
}

export interface WeatherProvider {
  name: string;
  current(at: LatLng): Promise<WeatherSnapshot>;
}

export const unavailableWeather = (reason: string): WeatherSnapshot => ({
  tempC: null,
  condition: reason,
  isRaining: false,
  icon: "unknown",
  provenance: "unavailable",
  provider: "none",
  fetchedAt: new Date().toISOString(),
});

class OpenMeteoProvider implements WeatherProvider {
  name = "Open-Meteo";
  async current(at: LatLng): Promise<WeatherSnapshot> {
    const lat = at.lat.toFixed(2);
    const lng = at.lng.toFixed(2);
    return cached(`wx:${lat},${lng}`, 10 * 60_000, async () => {
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&current=temperature_2m,apparent_temperature,is_day,weather_code,precipitation&hourly=precipitation_probability&forecast_hours=3&timezone=${encodeURIComponent(BRAND.timezone)}`;
      const res = await withRetry(async () => {
        const r = await fetchWithTimeout(url, { timeoutMs: 5000 });
        if (!r.ok) throw new Error(`open-meteo ${r.status}`);
        return r.json();
      }, 1);
      const c = res.current;
      return {
        tempC: Math.round(c.temperature_2m),
        feelsLikeC: Math.round(c.apparent_temperature),
        ...describe(c.weather_code, c.is_day === 1),
        precipitationProbability: res.hourly?.precipitation_probability?.[0] ?? null,
        provenance: "live",
        provider: this.name,
        attribution: { label: "Weather data by Open-Meteo.com (CC BY 4.0)", url: "https://open-meteo.com/" },
        fetchedAt: new Date().toISOString(),
      } satisfies WeatherSnapshot;
    });
  }
}

export async function getWeather(at: LatLng = BRAND.cityCenter): Promise<WeatherSnapshot> {
  if (env.weatherProvider === "none") return unavailableWeather("Weather provider not configured");
  try {
    return await new OpenMeteoProvider().current(at);
  } catch (e) {
    log("warn", "weather.failed", { error: String(e) });
    return unavailableWeather("Weather unavailable right now");
  }
}
