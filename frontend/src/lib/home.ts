// Home's rules (docs/DESIGN.md §6.1). Pure: every date comes in as a Sydney
// YYYY-MM-DD from lib/today.ts, so the page stays right if the Sync stops.
import { daysBetween, shortDate } from "./today.ts";
import type { QualityTarget, SessionType, TargetStatus } from "../types/training.ts";

export type GoalState = { kind: "countdown"; days: number } | { kind: "race-day" } | null;

/** The Goal card: days left, "Race day" on the day, gone after it. */
export function goalState(goalDate: string, today: string): GoalState {
  const days = daysBetween(today, goalDate);
  if (days < 0) return null;
  return days === 0 ? { kind: "race-day" } : { kind: "countdown", days };
}

/** The small line for a goal ahead of the main one, e.g. "4-lap test in 16 days"; null once past. */
export function testLine(name: string, date: string, today: string): string | null {
  const days = daysBetween(today, date);
  if (days < 0) return null;
  if (days === 0) return `${name} today`;
  return `${name} in ${days} ${days === 1 ? "day" : "days"}`;
}

/** The Week whose from–to holds Today; null before Week 0 and after the last Week. */
export function currentWeek<T extends { from: string; to: string }>(weeks: T[], today: string): T | null {
  return weeks.find((w) => w.from <= today && today <= w.to) ?? null;
}

export interface EasyCount { done: number; target: number }

/** Easy = the Week's runs that are neither its Quality Session nor its Long Run, against min runs − 2. */
export function easyCount(w: {
  runs: { count: number; min: number };
  quality: { run_id: string | null };
  long: { run_id: string | null };
}): EasyCount | null {
  const target = w.runs.min - 2;
  if (target <= 0) return null;
  const taken = (w.quality.run_id !== null ? 1 : 0) + (w.long.run_id !== null ? 1 : 0);
  return { done: Math.max(0, w.runs.count - taken), target };
}

export type Ring = "todo" | "partial" | "done";

/** A target's ring. Mid-week a target is to do, never missed. */
export function ring(status: TargetStatus): Ring {
  return status === "done" ? "done" : status === "partial" ? "partial" : "todo";
}

export function easyRing(e: EasyCount): Ring {
  return e.done >= e.target ? "done" : e.done > 0 ? "partial" : "todo";
}

/** This Week's Quality Session until it has a run, then next Week's. */
export function nextQuality<T extends { n: number; from: string; to: string; quality: { run_id: string | null } }>(
  weeks: T[],
  today: string,
): { week: T; when: "this week" | "next week" } | null {
  const now = currentWeek(weeks, today);
  if (!now) return null;
  if (now.quality.run_id === null) return { week: now, when: "this week" };
  const next = weeks.find((w) => w.n === now.n + 1);
  return next ? { week: next, when: "next week" } : null;
}

/** A Week's Quality Session target from the Plan; the Test takes its reps and laps from the 4-lap goal. */
export function planTarget(
  plan: { goals: { four_lap: { reps: number; laps_per_rep: number } }; weeks: { n: number; quality: QualityTarget | "test" }[] },
  n: number,
): QualityTarget | null {
  const q = plan.weeks.find((w) => w.n === n)?.quality;
  if (q === undefined) return null;
  if (q === "test") return { reps: plan.goals.four_lap.reps, laps_per_rep: plan.goals.four_lap.laps_per_rep, pace: "test" };
  return q;
}

/** Seconds per lap and per rep at a pace, over the shortest and longest lap. Null for a timed target or no pace. */
export function qualityRanges(
  target: Partial<QualityTarget>,
  paceSPerKm: number | null,
  lapM: [number, number],
): { lap: [number, number]; rep: [number, number] | null } | null {
  if (target.laps_per_rep === undefined || paceSPerKm === null) return null;
  const at = (metres: number): number => Math.round((paceSPerKm * metres) / 1000);
  const laps = target.laps_per_rep;
  return {
    lap: [at(lapM[0]), at(lapM[1])],
    rep: laps > 1 ? [at(lapM[0] * laps), at(lapM[1] * laps)] : null,
  };
}

export type Freshness = "green" | "amber" | "red";

/** How long since the last Sync: green under 2 days, amber 2 to 4, red beyond. */
export function freshness(generatedAt: string, now: Date): Freshness {
  const days = (now.getTime() - Date.parse(generatedAt)) / 86_400_000;
  return days < 2 ? "green" : days <= 4 ? "amber" : "red";
}

/** The small print's sync line. `syncedOn` is the Sydney date of the last Sync. */
export function syncText(level: Freshness, syncedOn: string, lastRunDays: number): string {
  if (level === "red") return `Sync hasn't run since ${shortDate(syncedOn)}`;
  if (lastRunDays === 0) return "Last run today";
  return `Last run ${lastRunDays} ${lastRunDays === 1 ? "day" : "days"} ago`;
}

const TITLES: Partial<Record<SessionType, string>> = {
  quality: "Quality Session",
  long: "Long Run",
  easy: "Easy Run",
  bagels: "Bagels Run",
};

/** A run's title from its session type; the Test and the race use the Plan's goal names. */
export function runTitle(type: SessionType, name: string | null, goals: { fourLap: string; osaka: string }): string {
  if (type === "test") return goals.fourLap;
  if (type === "race") return goals.osaka;
  return TITLES[type] ?? name ?? "Run";
}

/** Seconds → "3:41", "24:27" or "1:43:06". */
export function clock(totalS: number): string {
  const s = Math.round(totalS);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const ss = String(s % 60).padStart(2, "0");
  return h > 0 ? `${h}:${String(m).padStart(2, "0")}:${ss}` : `${m}:${ss}`;
}
