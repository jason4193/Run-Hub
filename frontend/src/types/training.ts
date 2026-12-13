// The training Outputs the site reads from data/training/, written by `pnpm run derive`.
// Only the fields the site reads. Kept in step with scripts/lib/weeks.ts,
// scripts/lib/sessions.ts and scripts/lib/plan.ts; the frontend never imports from scripts/.

export type TargetStatus = "done" | "partial" | "pending" | "missed";
export type SessionType = "quality" | "long" | "easy" | "bagels" | "test" | "race" | "unplanned";

export interface QualityBlock {
  id: string;
  kind: "quality" | "test";
  text: string;
  status: "done" | "pending" | "missed";
  run_id: string | null;
  date: string | null;
  target_pace_s_per_km: number | null;
  target_pace: string | null;
}

export interface LongBlock {
  id: string;
  kind: "long" | "race";
  text: string;
  status: TargetStatus;
  planned_km: number;
  actual_km: number | null;
  run_id: string | null;
  date: string | null;
}

/** One row of data/training/weeks.json. */
export interface WeekRow {
  n: number;
  from: string;
  to: string;
  phase: string;
  km: { planned: number; actual: number };
  runs: { count: number; min: number; max: number };
  quality: QualityBlock | null;
  long: LongBlock;
}

export interface WeeksFile {
  schemaVersion: 1;
  generatedAt: string;
  weeks: WeekRow[];
}

/** One row of data/training/sessions.json. */
export interface SessionRow {
  date: string;
  id: string;
  type: SessionType;
  avg_hr_bpm: number | null;
  name: string | null;
}

export interface SessionsFile {
  schemaVersion: 1;
  generatedAt: string;
  sessions: SessionRow[];
}

/** A Week's Quality Session target. `pace` is "m:ss", "test", "threshold" or "max_even". */
export interface QualityTarget {
  reps: number;
  laps_per_rep?: number;
  distance_m?: number;
  duration_s?: number;
  pace: string;
  rest_s?: number;
}

/** data/training/plan.json: the Plan as loaded. */
export interface PlanFile {
  block: { lap_m: [number, number]; threshold: { pace: string | null } };
  goals: {
    four_lap: { name: string; date?: string; postponed?: string; reps: number; laps_per_rep: number; pace: string };
    osaka: { name: string; date: string; goal_finish_s: number };
  };
  weeks: { n: number; quality: QualityTarget | "test" | "none" }[];
}
