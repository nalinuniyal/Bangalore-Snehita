import { Cloud, CloudFog, CloudLightning, CloudRain, HelpCircle, Moon, Sun } from "lucide-react";
import type { WeatherSnapshot } from "@snehita/shared";
import { Card } from "./ui/primitives";
import { ProvenanceBadge } from "./provenance";

const ICONS = { sun: Sun, cloud: Cloud, rain: CloudRain, storm: CloudLightning, fog: CloudFog, moon: Moon, unknown: HelpCircle };

export function WeatherCard({ w, place }: { w: WeatherSnapshot; place: string }) {
  const Icon = ICONS[w.icon];
  return (
    <Card className="flex h-full flex-col gap-3 p-4">
      <div className="flex items-center justify-between">
        <p className="text-xs font-semibold uppercase tracking-wider text-subtle">Weather · {place}</p>
        <ProvenanceBadge value={w.provenance} />
      </div>
      <div className="flex items-center gap-3">
        <div className="grid size-12 place-items-center rounded-2xl bg-cyan-soft">
          <Icon className="size-6 text-cyan" />
        </div>
        <div>
          <p className="font-display text-3xl font-semibold leading-none">{w.tempC !== null ? `${w.tempC}°` : "--"}</p>
          <p className="text-sm text-muted">{w.condition}</p>
        </div>
      </div>
      {w.precipitationProbability != null && <p className="text-xs text-muted">Chance of rain in the next hour: {w.precipitationProbability}%</p>}
      {w.attribution && (
        <a href={w.attribution.url} target="_blank" rel="noreferrer" className="mt-auto text-[10.5px] text-subtle hover:text-fg">
          {w.attribution.label}
        </a>
      )}
    </Card>
  );
}
