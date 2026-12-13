import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import type { RunDetailsSnapshot } from "./details.ts";
import { frozenNotes, frozenPaceCurve, frozenPlan } from "./fixtures/index.ts";
import { DeriveError, deriveSessions } from "./sessions.ts";
import { deriveStatus, statusText, STATUS_MAX_BYTES, type PaceCurve } from "./status.ts";
import { deriveWeeks } from "./weeks.ts";
import type { Plan } from "./plan.ts";

/** The live Run Details, cut to 13 Sep – 27 Oct so new runs never move the numbers. */
const live: RunDetailsSnapshot = JSON.parse(readFileSync(new URL("../../data/run-details.json", import.meta.url), "utf8"));
const fixture = {
  runs: live.runs.filter((r) => r.start_date_local !== null && r.start_date_local >= "2026-09-13" && r.start_date_local < "2026-10-28"),
};
const plan = frozenPlan;
const allNotes = frozenNotes;
/** Notes cut to the same window as the runs, so a later Note never points at a run outside it. */
const notes = { ...allNotes, entries: Object.fromEntries(Object.entries(allNotes.entries).filter(([date]) => date < "2026-10-28")) };
const paceCurve: PaceCurve = frozenPaceCurve;

function statusOn(today: string, runs = fixture.runs, withNotes = notes, p: Plan = plan) {
  const cut = runs.filter((r) => r.start_date_local === null || r.start_date_local.slice(0, 10) <= today);
  const notesCut = { ...withNotes, entries: Object.fromEntries(Object.entries(withNotes.entries).filter(([date]) => date <= today)) };
  const { sessions } = deriveSessions(cut, p, notesCut, today);
  return deriveStatus(deriveWeeks(sessions, cut, p, today), sessions, p, paceCurve, today, live.generatedAt);
}

test("8 Oct: Week 0 current, quality done, next is Week 1", () => {
  const s = statusOn("2026-10-08");
  assert.ok(s.current_week);
  assert.equal(s.current_week.n, 0);
  assert.equal(s.current_week.quality!.status, "done");
  assert.deepEqual(s.current_week.remaining, { km_left: 11.8, runs_left: [2, 3] });
  assert.ok(!("flags" in s.current_week));
  assert.ok(s.next_quality);
  assert.equal(s.next_quality.id, "w01-quality");
  assert.deepEqual(s.next_quality.week, { n: 1, from: "2026-10-12", to: "2026-10-18" });
  assert.equal(s.next_quality.rep_range, null);
  assert.equal(s.goals.four_lap.days_left, 68);
  assert.deepEqual(s.goals.osaka, { date: "2027-02-28", days_left: 143, goal_finish_s: 18000, goal_finish: "5:00:00" });
  assert.deepEqual(s.sync, {
    last_activity_date: "2026-10-07",
    days_since_last_run: 1,
    note: "compare generatedAt to now; if > 2 days old the Action has stopped",
  });
});

test("12 Oct is Week 1", () => {
  assert.equal(statusOn("2026-10-12").current_week?.n, 1);
});

test("28 Oct: Week 3, its quality next, flags of the last four weeks", () => {
  const s = statusOn("2026-10-28");
  assert.equal(s.current_week?.n, 3);
  assert.deepEqual(s.current_week?.remaining, { km_left: 23, runs_left: [2, 3] });
  assert.ok(s.next_quality);
  assert.equal(s.next_quality.id, "w03-quality");
  assert.equal(s.next_quality.date, null);
  assert.deepEqual(s.next_quality.rep_range_s, [351, 374]);
  assert.equal(s.next_quality.rep_range, "5:51–6:14");
  assert.deepEqual(s.last_4_weeks.map((w) => w.n), [2, 1, 0]);
  assert.deepEqual(s.last_4_weeks[0], {
    n: 2, from: "2026-10-19",
    km: { planned: 34, actual: 34.3 },
    runs: { count: 5, min: 4, max: 5 },
    quality: { status: "done", spread_s: 28, avg_pace: "4:20", target_pace: "4:15", delta_s: 5, substitute: null },
    long: { status: "done", planned_km: 13, actual_km: 12.3 },
    bagels: { status: "done" },
    easy_share: 1, moderate_share: 0.21,
  });
  assert.equal(s.flags.length, 8);
  assert.deepEqual(s.checkpoints, [
    { id: "A", week: { n: 4, from: "2026-11-02", to: "2026-11-08" }, verdict: "fail", note: plan.checkpoints.A.note },
    { id: "B", week: { n: 7, from: "2026-11-23", to: "2026-11-29" }, verdict: "fail", note: plan.checkpoints.B.note },
  ]);
  assert.deepEqual(s.best_efforts.map((b) => [b.label, b.time, b.pace]), [
    ["400 m", "1:16", "3:10"],
    ["1 km", "3:41", "3:41"],
    ["5 km", "24:27", "4:53"],
  ]);
  assert.deepEqual(s.goals.four_lap, { date: "2026-12-15", days_left: 48, postponed: null, test_pace: "4:20", test_pace_status: "set", priority: "benchmark" });
  assert.deepEqual(Object.keys(s), [
    "schemaVersion", "generatedAt", "today", "sync", "current_week", "next_quality", "goals",
    "checkpoints", "last_4_weeks", "best_efforts", "official_efforts", "flags",
  ]);
  assert.deepEqual(s.official_efforts, []);
});

test("official times listed apart from the GPS best efforts, the best per distance", () => {
  const official = (time: string) => ({ event: "Centennial parkrun", distance_m: 5000, time });
  const raced = {
    ...notes,
    entries: {
      ...notes.entries,
      "2026-10-07": { session: "w00-quality", official: official("25:13") },
      "2026-10-10": { official: official("25:40") },
    },
  };
  const s = statusOn("2026-10-28", fixture.runs, raced);
  assert.deepEqual(s.official_efforts, [
    { event: "Centennial parkrun", distance_m: 5000, time_s: 1513, time: "25:13", pace_s_per_km: 303, pace: "5:03", date: "2026-10-07", run_id: "i194473587" },
  ]);
  assert.deepEqual(s.best_efforts, statusOn("2026-10-28").best_efforts);
  assert.equal(s.last_4_weeks.find((w) => w.n === 0)?.quality!.substitute, "Centennial parkrun");
  assert.ok(s.flags.every((f) => !(f.kind === "spread" && f.week === 0)));
});

test("flags beyond the last four finished weeks stay out of status", () => {
  const s = statusOn("2026-11-30");
  assert.ok(s.flags.every((f) => f.week === 8 || (f.week >= 4 && f.week <= 7)));
});

test("outside the block", () => {
  const before = statusOn("2026-10-01");
  assert.equal(before.current_week, null);
  assert.equal(before.next_quality?.id, "w00-quality");
  const after = statusOn("2027-03-01");
  assert.equal(after.current_week, null);
  assert.equal(after.next_quality, null);
});

test("status.json is one line under 10 KB, and too big fails", () => {
  const s = statusOn("2026-10-28");
  const text = statusText(s);
  assert.equal(text.indexOf("\n"), text.length - 1);
  assert.ok(Buffer.byteLength(text) < STATUS_MAX_BYTES);
  const big = { ...s, flags: Array.from({ length: 200 }, (_, i) => s.flags[i % s.flags.length]) };
  assert.throws(() => statusText(big), DeriveError);
});

test("next_quality skips weeks with quality: none", () => {
  const p = structuredClone(plan);
  p.weeks[3].quality = "none";
  assert.equal(statusOn("2026-10-28", fixture.runs, notes, p).next_quality?.id, "w04-quality");
  p.weeks[4].quality = "none";
  assert.equal(statusOn("2026-10-28", fixture.runs, notes, p).next_quality?.id, "w05-quality");
  const s = statusOn("2026-10-28", fixture.runs, notes, p);
  assert.equal(s.current_week?.quality, null);
});

test("next_quality gives the target pace resolved from the Plan", () => {
  assert.equal(statusOn("2026-10-08").next_quality?.target_pace, null);
  assert.equal(statusOn("2026-10-28").next_quality?.target_pace, "4:20");
  const p = structuredClone(plan);
  p.weeks[3].quality = { reps: 1, duration_s: 1200, pace: "threshold" };
  const s = statusOn("2026-10-28", fixture.runs, notes, p);
  assert.equal(s.next_quality?.text, "20 min @ threshold");
  assert.equal(s.next_quality?.target_pace, "5:10");
  assert.equal(s.next_quality?.rep_range, null);
});

test("a postponed 4-lap goal has no date and no countdown", () => {
  const p = structuredClone(plan);
  delete p.goals.four_lap.date;
  p.goals.four_lap.postponed = "after Osaka";
  p.weeks[10].quality = "none";
  const s = statusOn("2026-10-28", fixture.runs, notes, p);
  assert.deepEqual(s.goals.four_lap, { date: null, days_left: null, postponed: "after Osaka", test_pace: "4:20", test_pace_status: "set", priority: "benchmark" });
});
