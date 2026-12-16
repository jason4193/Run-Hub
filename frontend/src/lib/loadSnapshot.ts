import type { ActivitiesSnapshot, PaceCurveSnapshot } from "../types/snapshot";
import type { PlanFile, SessionsFile, WeeksFile } from "../types/training";

// Host-agnostic. Reads the static JSON the build served; never calls intervals.icu.
// BASE_URL respects the Vite `base` (e.g. /Run-Hub/ on GitHub Pages project pages).
const BASE = import.meta.env.BASE_URL;
// Always ask the server: Chrome kept serving a cached Snapshot after a deploy, even
// past max-age and after a hard reload (#68). An unchanged file comes back as a 304.
const FRESH: RequestInit = { cache: "no-cache" };

export async function loadActivities(): Promise<ActivitiesSnapshot> {
  const res = await fetch(`${BASE}data/activities.json`, FRESH);
  if (!res.ok) throw new Error(`activities.json ${res.status}`);
  return res.json();
}

export async function loadPaceCurve(): Promise<PaceCurveSnapshot> {
  const res = await fetch(`${BASE}data/pace-curve.json`, FRESH);
  if (!res.ok) throw new Error(`pace-curve.json ${res.status}`);
  return res.json();
}

async function loadJson<T>(path: string): Promise<T> {
  const res = await fetch(`${BASE}data/${path}`, FRESH);
  if (!res.ok) throw new Error(`${path} ${res.status}`);
  return res.json() as Promise<T>;
}

export const loadPlan = (): Promise<PlanFile> => loadJson<PlanFile>("training/plan.json");
export const loadWeeks = (): Promise<WeeksFile> => loadJson<WeeksFile>("training/weeks.json");
export const loadSessions = (): Promise<SessionsFile> => loadJson<SessionsFile>("training/sessions.json");
