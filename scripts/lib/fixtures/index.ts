/**
 * Frozen inputs for the Sync's logic tests (#36): the Plan and notes as of 13 Dec 2026, and the pace curve as of
 * 4 Dec 2026 (before the 5 Dec parkrun). A Change Brief or a new best effort never moves a test. Update these files
 * only when the schema changes, such as a new required key; never for a Change Brief.
 */
import { readFileSync } from "node:fs";
import { parseNotes, type Notes } from "../notes.ts";
import { parsePlan, type Plan } from "../plan.ts";
import type { PaceCurve } from "../status.ts";

const read = (name: string) => readFileSync(new URL(name, import.meta.url), "utf8");

export const frozenPlan: Plan = parsePlan(read("plan.yaml"), "fixtures/plan.yaml");
export const frozenNotes: Notes = parseNotes(read("notes.yaml"), "fixtures/notes.yaml", frozenPlan);
export const frozenPaceCurve: PaceCurve = JSON.parse(read("pace-curve.json"));
