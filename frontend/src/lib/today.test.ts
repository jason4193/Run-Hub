import { test } from "node:test";
import assert from "node:assert/strict";
import { daysBetween, shortDate, sydneyTime, sydneyToday, whenLabel } from "./today.ts";

test("Today is the Sydney date, not the UTC date", () => {
  assert.equal(sydneyToday(new Date("2026-11-29T13:30:00Z")), "2026-11-30"); // 00:30 AEDT
  assert.equal(sydneyToday(new Date("2026-11-29T12:30:00Z")), "2026-11-29"); // 23:30 AEDT
  assert.equal(sydneyToday(new Date("2026-06-30T14:30:00Z")), "2026-07-01"); // 00:30 AEST
});

test("days between two dates count calendar days", () => {
  assert.equal(daysBetween("2026-11-29", "2027-02-28"), 91);
  assert.equal(daysBetween("2026-11-30", "2027-02-28"), 90);
  assert.equal(daysBetween("2027-02-28", "2027-02-28"), 0);
  assert.equal(daysBetween("2027-03-01", "2027-02-28"), -1);
});

test("a short date has its weekday, day and month", () => {
  assert.equal(shortDate("2026-11-28"), "Sat 28 Nov");
  assert.equal(shortDate("2026-12-15"), "Tue 15 Dec");
});

test("a run's when reads by its local start", () => {
  assert.equal(whenLabel("2026-11-29T07:39:43", "2026-11-29"), "this morning");
  assert.equal(whenLabel("2026-11-29T12:00:00", "2026-11-29"), "this afternoon");
  assert.equal(whenLabel("2026-11-29T17:00:00", "2026-11-29"), "this evening");
  assert.equal(whenLabel("2026-11-29T07:39:43", "2026-11-30"), "yesterday");
  assert.equal(whenLabel("2026-11-28T07:00:00", "2026-11-30"), "Sat 28 Nov");
});

test("a Sydney clock time reads am and pm, with 12 for noon and midnight", () => {
  assert.equal(sydneyTime(new Date("2026-11-29T04:15:00Z")), "3:15 pm");
  assert.equal(sydneyTime(new Date("2026-11-29T13:05:00Z")), "12:05 am");
  assert.equal(sydneyTime(new Date("2026-11-29T01:00:00Z")), "12:00 pm");
  assert.equal(sydneyTime(new Date("2026-11-28T20:09:00Z")), "7:09 am");
});
