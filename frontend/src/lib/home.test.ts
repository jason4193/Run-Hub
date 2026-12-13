import { test } from "node:test";
import assert from "node:assert/strict";
import {
  clock, currentWeek, easyCount, easyRing, goalState, nextQuality, planTarget,
  qualityRanges, ring, runTitle, syncedText, testLine,
} from "./home.ts";

const span = (n: number, from: string, to: string, qualityRun: string | null = null) =>
  ({ n, from, to, quality: { run_id: qualityRun } });
const WEEKS = [
  span(7, "2026-11-23", "2026-11-29", "i215149103"),
  span(8, "2026-11-30", "2026-12-06"),
  span(20, "2027-02-22", "2027-02-28", "i1"),
];

test("the Goal card counts down, reads race day, then goes", () => {
  assert.deepEqual(goalState("2027-02-28", "2026-11-29"), { kind: "countdown", days: 91 });
  assert.deepEqual(goalState("2027-02-28", "2027-02-28"), { kind: "race-day" });
  assert.equal(goalState("2027-02-28", "2027-03-01"), null);
});

test("the test line counts down to the test day, then goes", () => {
  assert.equal(testLine("4-lap test", "2026-12-15", "2026-11-29"), "4-lap test in 16 days");
  assert.equal(testLine("4-lap test", "2026-12-15", "2026-12-14"), "4-lap test in 1 day");
  assert.equal(testLine("4-lap test", "2026-12-15", "2026-12-15"), "4-lap test today");
  assert.equal(testLine("4-lap test", "2026-12-15", "2026-12-16"), null);
  assert.equal(testLine("4-lap test", undefined, "2026-12-14"), null); // postponed: no date, no line
});

test("the current Week is the one holding Today", () => {
  assert.equal(currentWeek(WEEKS, "2026-11-29")?.n, 7);
  assert.equal(currentWeek(WEEKS, "2026-11-30")?.n, 8);
  assert.equal(currentWeek(WEEKS, "2026-10-04"), null);
  assert.equal(currentWeek(WEEKS, "2027-03-01"), null);
});

test("Easy counts runs that are neither the Quality Session nor the Long Run", () => {
  const week = (count: number, min: number, q: string | null, l: string | null) =>
    ({ runs: { count, min }, quality: { run_id: q }, long: { run_id: l } });
  assert.deepEqual(easyCount(week(3, 4, "q", "l")), { done: 1, target: 2 }); // Week 7 on 29 Nov
  assert.deepEqual(easyCount(week(2, 4, "q", null)), { done: 1, target: 2 }); // a partial Quality Session is not Easy
  assert.deepEqual(easyCount(week(0, 4, null, null)), { done: 0, target: 2 });
  assert.deepEqual(easyCount(week(1, 3, "q", "l")), { done: 0, target: 1 }); // never below 0
  assert.equal(easyCount(week(1, 2, null, null)), null); // no Easy target
});

test("in a Week with no Quality Session, Easy is every run but the Long Run", () => {
  const week = (count: number, min: number, l: string | null) => ({ runs: { count, min }, quality: null, long: { run_id: l } });
  assert.deepEqual(easyCount(week(2, 3, "l")), { done: 1, target: 2 }); // Week 10: runs 3–4, no quality
  assert.deepEqual(easyCount(week(0, 3, null)), { done: 0, target: 2 });
  assert.equal(easyCount(week(1, 1, null)), null);
});

test("rings never read missed mid-week", () => {
  assert.equal(ring("done"), "done");
  assert.equal(ring("partial"), "partial");
  assert.equal(ring("pending"), "todo");
  assert.equal(ring("missed"), "todo");
  assert.equal(easyRing({ done: 0, target: 2 }), "todo");
  assert.equal(easyRing({ done: 1, target: 2 }), "partial");
  assert.equal(easyRing({ done: 2, target: 2 }), "done");
  assert.equal(easyRing({ done: 3, target: 2 }), "done");
});

test("the next Quality Session is this Week's until it has a run", () => {
  assert.deepEqual(nextQuality(WEEKS, "2026-11-29"), { week: WEEKS[1], when: "next week" });
  assert.deepEqual(nextQuality(WEEKS, "2026-11-30"), { week: WEEKS[1], when: "this week" });
  assert.equal(nextQuality(WEEKS, "2027-02-28"), null); // race week done, no Week 21
  assert.equal(nextQuality(WEEKS, "2027-03-01"), null);
});

test("the next Quality Session skips Weeks that have none", () => {
  const weeks = [
    { n: 10, from: "2026-12-14", to: "2026-12-20", quality: null },
    span(11, "2026-12-21", "2026-12-27"),
    span(15, "2027-01-18", "2027-01-24", "i9"),
    { n: 16, from: "2027-01-25", to: "2027-01-31", quality: null },
    span(17, "2027-02-01", "2027-02-07"),
  ];
  assert.deepEqual(nextQuality(weeks, "2026-12-14"), { week: weeks[1], when: "next week" });
  assert.deepEqual(nextQuality(weeks, "2027-01-24"), { week: weeks[4], when: "Week 17" });
  assert.deepEqual(nextQuality(weeks, "2027-01-26"), { week: weeks[4], when: "next week" });
});

test("a test Week's target takes its laps from the 4-lap goal", () => {
  const plan = {
    goals: { four_lap: { reps: 5, laps_per_rep: 4 } },
    weeks: [
      { n: 8, quality: { reps: 4, laps_per_rep: 4, pace: "test", rest_s: 600 } },
      { n: 10, quality: "test" as const },
      { n: 11, quality: "none" as const },
    ],
  };
  assert.deepEqual(planTarget(plan, 8), { reps: 4, laps_per_rep: 4, pace: "test", rest_s: 600 });
  assert.deepEqual(planTarget(plan, 10), { reps: 5, laps_per_rep: 4, pace: "test" });
  assert.equal(planTarget(plan, 11), null);
  assert.equal(planTarget(plan, 30), null);
});

test("lap and rep ranges come from the pace and the 450–480 m lap", () => {
  assert.deepEqual(qualityRanges({ laps_per_rep: 4 }, 260, [450, 480]), { lap: [117, 125], rep: [468, 499] }); // Week 8: 7:48–8:19 per rep
  assert.deepEqual(qualityRanges({ laps_per_rep: 1 }, 420, [450, 480]), { lap: [189, 202], rep: null });
  assert.equal(qualityRanges({ duration_s: 1200 }, 297, [450, 480]), null); // timed: pace only
  assert.equal(qualityRanges({ laps_per_rep: 4 }, null, [450, 480]), null); // no pace yet
});

test("the small print names when the Sync last ran, in Sydney time", () => {
  assert.equal(syncedText("2026-11-29T04:15:23Z", "2026-11-29"), "Synced today, 3:15 pm");
  assert.equal(syncedText("2026-11-29T04:15:23Z", "2026-11-30"), "Synced yesterday, 3:15 pm");
  assert.equal(syncedText("2026-11-29T04:15:23Z", "2026-12-05"), "Synced Sun 29 Nov, 3:15 pm");
  assert.equal(syncedText("2026-11-29T13:30:00Z", "2026-11-30"), "Synced today, 12:30 am"); // UTC is still the 29th
});

test("a run's title comes from its session type", () => {
  const names = { fourLap: "4-lap test", osaka: "Osaka Marathon" };
  assert.equal(runTitle("long", "Morning Run", names), "Long Run");
  assert.equal(runTitle("quality", "Morning Run", names), "Quality Session");
  assert.equal(runTitle("easy", "Morning Run", names), "Easy Run");
  assert.equal(runTitle("bagels", "Morning Run", names), "Bagels Run");
  assert.equal(runTitle("test", "Morning Run", names), "4-lap test");
  assert.equal(runTitle("race", "Morning Run", names), "Osaka Marathon");
  assert.equal(runTitle("unplanned", "Afternoon Run", names), "Afternoon Run");
  assert.equal(runTitle("unplanned", null, names), "Run");
});

test("a clock time drops the hour when there is none", () => {
  assert.equal(clock(221), "3:41");
  assert.equal(clock(1467), "24:27");
  assert.equal(clock(6186), "1:43:06");
});
