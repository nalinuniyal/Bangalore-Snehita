"use client";
import { useEffect, useState } from "react";
import { Check, Trash2 } from "lucide-react";
import { NEIGHBOURHOODS, type UserPreferences } from "@snehita/shared";
import { deleteMyData, loadPrefs, savePrefs } from "@/lib/prefs";
import { Button, Card, Chip, Skeleton } from "./ui/primitives";

const CUISINES = ["South Indian", "Karnataka", "Andhra", "Kerala", "North Indian", "Mughlai", "Chinese", "Continental", "Cafe", "Desserts", "Street food"];
const NIGHTLIFE = ["Breweries", "Live music", "Quiet bars", "Dancing", "Comedy", "Early nights"];
const MUSIC = ["Indie", "Jazz", "Rock", "EDM", "Bollywood", "Carnatic", "Kannada", "Hip-hop"];
const FITNESS = ["Running", "Gym", "Yoga", "Cycling", "Trekking", "Swimming"];
const MODES = [
  ["metro", "Metro"],
  ["cab", "Cab"],
  ["auto", "Auto"],
  ["two_wheeler", "Two-wheeler"],
  ["car", "Own car"],
  ["bus", "BMTC bus"],
  ["walk", "Walk"],
] as const;
const LANGS = ["English", "Kannada", "Hindi", "Tamil", "Telugu", "Malayalam"];
const NOTIFS = ["Traffic departure reminders", "Rain alerts", "Events matching interests", "Saved place updates", "Weekend suggestions", "Itinerary reminders"];

export function PreferencesForm() {
  const [p, setP] = useState<UserPreferences | null>(null);
  const [synced, setSynced] = useState(false);
  const [status, setStatus] = useState<string | null>(null);

  useEffect(() => {
    loadPrefs().then((r) => {
      setP(r.prefs);
      setSynced(r.synced);
    });
  }, []);

  if (!p) return <Skeleton className="h-96" />;

  const toggleIn = <K extends keyof UserPreferences>(key: K, v: string) =>
    setP((cur) => {
      const arr = (cur![key] as string[]) ?? [];
      return { ...cur!, [key]: arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v] };
    });

  const group = (title: string, hint: string | null, children: React.ReactNode) => (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-1 text-sm font-medium">{title}</legend>
      {hint && <p className="-mt-1 mb-1 text-xs text-subtle">{hint}</p>}
      <div className="flex flex-wrap gap-2">{children}</div>
    </fieldset>
  );

  return (
    <form
      className="flex flex-col gap-5"
      onSubmit={async (e) => {
        e.preventDefault();
        try {
          const r = await savePrefs(p);
          setSynced(r.synced);
          setStatus(r.synced ? "Saved to your account" : "Saved on this device");
        } catch {
          setStatus("Couldn't save. Please try again.");
        }
        setTimeout(() => setStatus(null), 3000);
      }}
    >
      <Card className="flex flex-col gap-5 p-5">
        {group(
          "Food preference",
          null,
          (
            [
              ["no_preference", "No preference"],
              ["veg", "Vegetarian"],
              ["eggetarian", "Eggetarian"],
              ["non_veg", "Non-vegetarian"],
              ["vegan", "Vegan"],
            ] as const
          ).map(([v, l]) => (
            <Chip type="button" key={v} active={p.diet === v} onClick={() => setP({ ...p, diet: v })}>
              {l}
            </Chip>
          )),
        )}
        {group(
          "Usual budget",
          null,
          (
            [
              ["budget", "₹ Budget"],
              ["moderate", "₹₹ Moderate"],
              ["premium", "₹₹₹ Premium"],
            ] as const
          ).map(([v, l]) => (
            <Chip type="button" key={v} active={p.budget === v} onClick={() => setP({ ...p, budget: v })}>
              {l}
            </Chip>
          )),
        )}
        {group("Favourite neighbourhoods", null, NEIGHBOURHOODS.map((n) => (
          <Chip type="button" key={n.slug} active={p.favouriteNeighbourhoods.includes(n.slug)} onClick={() => toggleIn("favouriteNeighbourhoods", n.slug)}>
            {n.name}
          </Chip>
        )))}
        {group("Cuisines you love", null, CUISINES.map((c) => (
          <Chip type="button" key={c} active={p.cuisines.includes(c)} onClick={() => toggleIn("cuisines", c)}>
            {c}
          </Chip>
        )))}
      </Card>
      <Card className="flex flex-col gap-5 p-5">
        {group("Nightlife", null, NIGHTLIFE.map((c) => (
          <Chip type="button" key={c} active={p.nightlife.includes(c)} onClick={() => toggleIn("nightlife", c)}>
            {c}
          </Chip>
        )))}
        {group("Music", null, MUSIC.map((c) => (
          <Chip type="button" key={c} active={p.music.includes(c)} onClick={() => toggleIn("music", c)}>
            {c}
          </Chip>
        )))}
        {group("Fitness", null, FITNESS.map((c) => (
          <Chip type="button" key={c} active={p.fitness.includes(c)} onClick={() => toggleIn("fitness", c)}>
            {c}
          </Chip>
        )))}
        {group("How you get around", null, MODES.map(([v, l]) => (
          <Chip type="button" key={v} active={p.travelModes.includes(v)} onClick={() => toggleIn("travelModes", v)}>
            {l}
          </Chip>
        )))}
        {group("Languages", null, LANGS.map((c) => (
          <Chip type="button" key={c} active={p.languages.includes(c)} onClick={() => toggleIn("languages", c)}>
            {c}
          </Chip>
        )))}
      </Card>
      <Card className="flex flex-col gap-4 p-5 text-sm">
        <label className="flex items-start gap-3">
          <input type="checkbox" checked={p.drinksAlcohol} onChange={(e) => setP({ ...p, drinksAlcohol: e.target.checked })} className="mt-0.5 size-4 accent-[var(--purple)]" />
          <span>
            I&apos;m 21 or older and happy to get drink suggestions
            <span className="block text-xs text-subtle">Karnataka&apos;s legal drinking age is 21. Leave unticked to hide alcohol recommendations.</span>
          </span>
        </label>
        <label className="flex items-start gap-3">
          <input type="checkbox" checked={p.personalizeWithHistory} onChange={(e) => setP({ ...p, personalizeWithHistory: e.target.checked })} className="mt-0.5 size-4 accent-[var(--purple)]" />
          <span>
            Use these preferences to personalise Snehita AI
            <span className="block text-xs text-subtle">Off by default. When on, your preferences (not your location) are shared with the AI for better answers.</span>
          </span>
        </label>
      </Card>
      <Card className="flex flex-col gap-3 p-5">
        <div className="flex items-center justify-between">
          <p className="text-sm font-medium">Notifications</p>
          <span className="text-xs text-subtle">Push notifications arrive with the mobile app (Phase 2/4)</span>
        </div>
        <ul className="grid gap-2 sm:grid-cols-2">
          {NOTIFS.map((n) => (
            <li key={n} className="flex items-center justify-between rounded-lg border border-line px-3 py-2 text-sm text-muted">
              {n}
              <span className="text-xs text-subtle">Off</span>
            </li>
          ))}
        </ul>
      </Card>
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit">
          <Check className="size-4" /> Save preferences
        </Button>
        {status && (
          <span role="status" className="text-sm text-success">
            {status}
          </span>
        )}
        <span className="text-xs text-subtle">{synced ? "Synced with your account" : "Stored on this device"}</span>
        <Button
          type="button"
          variant="danger"
          className="ml-auto"
          onClick={async () => {
            if (!confirm("Delete your saved places, preferences and chat history? This can't be undone.")) return;
            await deleteMyData();
            setStatus("Your data was deleted");
            setTimeout(() => location.reload(), 800);
          }}
        >
          <Trash2 className="size-4" /> Delete my data
        </Button>
      </div>
    </form>
  );
}
