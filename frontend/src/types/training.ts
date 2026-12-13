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
  reps: number;
  reps_planned: number;
  spread_s: number | null;
  avg_pace: string | null;
  target_pace_s_per_km: number | null;
  target_pace: string | null;
  substitute: string | null;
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
  bagels: { status: TargetStatus | null; run_id: string | null; date: string | null };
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
  distance_m: number;
  pace: string | null;
  avg_hr_bpm: number | null;
  under_cap: boolean | null;
  name: string | null;
  official: { event: string; time: string; pace: string } | null;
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
  block: {
    start: string;
    lap_m: [number, number];
    threshold: { pace: string | null };
    hr_cap: { from: string; bpm: number }[];
    bagels_run: { weekday: string; distance_km: number; effort: string; from: string; to: string };
  };
  goals: {
    four_lap: {
      name: string;
      date?: string;
      postponed?: string;
      reps: number;
      laps_per_rep: number;
      pace: string;
      pace_status?: string;
      pace_rule?: string;
    };
    osaka: {
      name: string;
      date: string;
      start: string;
      pace: string;
      distance_km: number;
      goal_finish_s: number;
      note?: string;
    };
  };
  weeks: { n: number; quality: QualityTarget | "test" | "none"; notes: string[] }[];
  checkpoints: Record<string, { week: number; pass: string; fail: string; verdict: string | null; note?: string }>;
  rules: Record<string, { title: string; lines: string[] }>;
}
