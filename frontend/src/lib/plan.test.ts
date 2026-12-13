import { test } from "node:test";
import assert from "node:assert/strict";
import {
  addDays, changedText, clampDay, hrCapOn, monthGrid, monthLabel, passCondition, plannedState,
  stepMonth, stepWeek, suggestedDay, weekLabel, weekdayDay,
} from "./plan.ts";

const PASS = "All three reps at 4:15-4:25 and the last no slower than the first -> advance to Week 5.";
const FAIL = "Otherwise -> repeat Week 3's targets next week instead of advancing.";

test("a date moves by whole days across months and years", () => {
  assert.equal(addDays("2026-12-31", 1), "2027-01-01");
  assert.equal(addDays("2027-03-01", -1), "2027-02-28");
});

test("a Suggested Day is the Friday for a Quality Session and the Sunday for a Long Run", () => {
  assert.equal(suggestedDay("2026-12-14", "quality"), "2026-12-18");
  assert.equal(suggestedDay("2026-12-14", "long"), "2026-12-20");
});

test("the Bagels Run's weekday falls in its Week", () => {
  assert.equal(weekdayDay("2026-12-14", "Tue"), "2026-12-15");
  assert.equal(weekdayDay("2026-12-14", "Mon"), "2026-12-14");
  assert.equal(weekdayDay("2026-12-14", "Sun"), "2026-12-20");
});

test("a planned day is missed only once its Week is over", () => {
  assert.equal(plannedState("2026-12-11", "2026-12-13", "2026-12-13"), "notyet");
  assert.equal(plannedState("2026-12-06", "2026-12-06", "2026-12-13"), "missed");
  assert.equal(plannedState("2026-12-20", "2026-12-20", "2026-12-13"), "planned");
  assert.equal(plannedState("2026-12-13", "2026-12-13", "2026-12-13"), "planned");
});

test("the HR cap on a date is the last cap that has started", () => {
  const caps = [{ from: "2026-10-05", bpm: 155 }, { from: "2026-10-16", bpm: 150 }];
  assert.equal(hrCapOn(caps, "2026-10-10"), 155);
  assert.equal(hrCapOn(caps, "2026-10-16"), 150);
  assert.equal(hrCapOn(caps, "2026-10-01"), null);
});

test("a checkpoint's pass condition and changed text split at the arrow", () => {
  assert.equal(passCondition(PASS), "All three reps at 4:15-4:25 and the last no slower than the first");
  assert.equal(changedText(PASS), "Advance to Week 5.");
  assert.equal(changedText(FAIL), "Repeat Week 3's targets next week instead of advancing.");
  assert.equal(passCondition("  No arrow here  "), "No arrow here");
  assert.equal(changedText("  No arrow here  "), "No arrow here");
});

test("the month grid is Monday-first and covers the whole month in full weeks", () => {
  const dec = monthGrid("2026-12-13");
  assert.equal(dec.length, 5);
  assert.equal(dec[0][0], "2026-11-30");
  assert.equal(dec[4][6], "2027-01-03");
  assert.ok(dec.every((row) => row.length === 7));
  const feb = monthGrid("2027-02-10");
  assert.equal(feb.length, 4);
  assert.equal(feb[0][0], "2027-02-01");
});

test("the Week label reads in one month or across two", () => {
  assert.equal(weekLabel(9, "2026-12-07", "2026-12-13"), "Week 9, 7–13 Dec");
  assert.equal(weekLabel(8, "2026-11-30", "2026-12-06"), "Week 8, 30 Nov–6 Dec");
  assert.equal(monthLabel("2026-12-13"), "December 2026");
});

test("a day is clamped into the Plan's range", () => {
  assert.equal(clampDay("2026-09-01", "2026-10-05", "2027-02-28"), "2026-10-05");
  assert.equal(clampDay("2027-03-09", "2026-10-05", "2027-02-28"), "2027-02-28");
  assert.equal(clampDay("2026-12-13", "2026-10-05", "2027-02-28"), "2026-12-13");
});

test("stepping moves a week or a month, landing on the 1st for a month", () => {
  assert.equal(stepWeek("2026-12-13", 1), "2026-12-20");
  assert.equal(stepWeek("2026-12-13", -1), "2026-12-06");
  assert.equal(stepMonth("2026-12-13", 1), "2027-01-01");
  assert.equal(stepMonth("2027-01-20", -1), "2026-12-01");
});
