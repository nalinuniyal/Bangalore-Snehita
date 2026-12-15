"use client";
import { useEffect, useState } from "react";
import { Bookmark, BookmarkCheck, Flag, Share2 } from "lucide-react";
import { listSaved, toggleSaved } from "@/lib/saved";
import { Button, inputCls } from "./ui/primitives";
import { track } from "./analytics";

export function PlaceActions({ id, slug, name }: { id: string; slug: string; name: string }) {
  const [saved, setSaved] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [reporting, setReporting] = useState(false);

  useEffect(() => {
    listSaved()
      .then((r) => setSaved(r.items.some((i) => i.slug === slug)))
      .catch(() => {});
  }, [slug]);

  const flash = (m: string) => {
    setMsg(m);
    setTimeout(() => setMsg(null), 2500);
  };

  const onSave = async () => {
    try {
      const now = await toggleSaved({ id, slug, name });
      setSaved(now);
      navigator.vibrate?.(10);
      track(now ? "place_saved" : "place_unsaved", { slug });
      flash(now ? "Saved to My Plans" : "Removed from saved");
    } catch {
      flash("Couldn't save right now");
    }
  };

  const onShare = async () => {
    const url = `${location.origin}/place/${slug}`;
    try {
      if (navigator.share) await navigator.share({ title: name, text: `${name} on Bangalore Snehita`, url });
      else {
        await navigator.clipboard.writeText(url);
        flash("Link copied");
      }
    } catch {}
  };

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap gap-2">
        <Button variant={saved ? "outline" : "primary"} onClick={onSave} aria-pressed={saved}>
          {saved ? <BookmarkCheck className="size-4" /> : <Bookmark className="size-4" />} {saved ? "Saved" : "Save"}
        </Button>
        <Button variant="outline" onClick={onShare}>
          <Share2 className="size-4" /> Share
        </Button>
        <Button variant="ghost" onClick={() => setReporting((r) => !r)} aria-expanded={reporting}>
          <Flag className="size-4" /> Report outdated info
        </Button>
      </div>
      {msg && (
        <p role="status" className="text-sm text-success">
          {msg}
        </p>
      )}
      {reporting && (
        <form
          className="glass flex flex-col gap-2 rounded-xl p-3"
          onSubmit={async (e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            const r = await fetch("/api/reports", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ entityType: "business", entityId: id, reason: f.get("reason"), details: f.get("details") || undefined }),
            });
            setReporting(false);
            flash(r.ok ? "Thanks! Our team will check it." : "Couldn't send the report. Try again later.");
          }}
        >
          <label className="text-sm font-medium" htmlFor="reason">
            What's wrong?
          </label>
          <select id="reason" name="reason" className={inputCls} defaultValue="outdated">
            <option value="outdated">Information is outdated</option>
            <option value="incorrect">Something is incorrect</option>
            <option value="closed">Place has closed</option>
            <option value="other">Something else</option>
          </select>
          <textarea name="details" maxLength={1000} rows={2} className={inputCls} placeholder="Details (optional). Please don't include personal information." />
          <Button type="submit" className="self-start">
            Send report
          </Button>
        </form>
      )}
    </div>
  );
}
