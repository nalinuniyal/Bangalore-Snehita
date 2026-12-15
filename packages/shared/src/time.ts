import type { BusinessHours } from "./types";

/** Returns the current day-of-week (0=Sun) and minutes since midnight in IST. */
export function istNow(date: Date = new Date()): { day: number; minutes: number; hour: number } {
  const ist = new Date(date.getTime() + (5.5 * 60 + date.getTimezoneOffset()) * 60_000);
  return { day: ist.getDay(), minutes: ist.getHours() * 60 + ist.getMinutes(), hour: ist.getHours() };
}

const toMin = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + (m || 0);
};

/** null when hours are unknown - never guess. */
export function isOpenAt(hours: BusinessHours[], date: Date = new Date()): boolean | null {
  if (!hours.length) return null;
  const { day, minutes } = istNow(date);
  for (const h of hours) {
    const open = toMin(h.open);
    const close = toMin(h.close);
    if (close > open) {
      if (h.day === day && minutes >= open && minutes < close) return true;
    } else {
      // past midnight
      if (h.day === day && minutes >= open) return true;
      if ((h.day + 1) % 7 === day && minutes < close) return true;
    }
  }
  return false;
}

export type DayPart = "early-morning" | "morning" | "afternoon" | "evening" | "night" | "late-night";

export function dayPart(date: Date = new Date()): DayPart {
  const { hour } = istNow(date);
  if (hour < 5) return "late-night";
  if (hour < 8) return "early-morning";
  if (hour < 12) return "morning";
  if (hour < 17) return "afternoon";
  if (hour < 21) return "evening";
  return "night";
}

export function greetingFor(date: Date = new Date()): string {
  const part = dayPart(date);
  switch (part) {
    case "early-morning":
      return "Early start! Filter coffee first?";
    case "morning":
      return "Good morning! What's the plan today?";
    case "afternoon":
      return "Hey! What's the plan this afternoon?";
    case "evening":
      return "Evening, friend. Where are we headed?";
    case "night":
      return "Night out or night in?";
    default:
      return "Still up? Let's find you something good.";
  }
}

export function isWeekend(date: Date = new Date()): boolean {
  const { day } = istNow(date);
  return day === 0 || day === 6;
}
