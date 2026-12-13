import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import {
  addDays, buildCards, cardIndexForDay, changedText, clampDay, clock12, hrCapOn, longWithoutKm, sessionWithoutPace, monthGrid, monthLabel, openIndex,
  passCondition, plannedState, stepMonth, stepWeek, suggestedDay, weekLabel, weekdayDay,
  type PlanCard,
} from "./plan.ts";
import type { PlanFile, SessionRow, WeekRow } from "../types/training.ts";

const data = (name: string) => JSON.parse(readFileSync(fileURLToPath(new URL(`../../../data/training/${name}`, import.meta.url)), "utf8"));
const plan: PlanFile = data("plan.json");
const weeks: WeekRow[] = data("weeks.json").weeks;
const sessions: SessionRow[] = data("sessions.json").sessions;
const build = (today = "2026-12-13", starts = new Map<string, string>(), runs = sessions): PlanCard[] =>
  buildCards({ plan, weeks, sessions: runs, starts, today });
const card = (cards: PlanCard[], key: string): PlanCard => {
  const found = cards.find((c) => c.key === key);
  assert.ok(found, `no card ${key}`);
  return found;
};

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

test("the Week 9 Quality Session is a card not yet run, with its target pace", () => {
  const c = card(build(), "w9-quality");
  assert.equal(c.date, "2026-12-11");
  assert.equal(c.state, "notyet");
  assert.equal(c.footer, "Week 9 ends today.");
  assert.deepEqual(c.stats, [{ text: "4 × 4 laps, 10 min rest", tone: "muted" }]);
  assert.deepEqual(c.big, { value: "4:20", unit: "/km" });
});

test("a Long Run whose Week is over and that was not run reads missed", () => {
  const c = card(build(), "w8-long");
  assert.equal(c.date, "2026-12-06");
  assert.equal(c.state, "missed");
  assert.equal(c.title, "Long Run, missed");
});

test("the Centennial parkrun shows its official pace in place of the Quality Session", () => {
  const c = card(build(), "i218378169");
  assert.deepEqual(c.big, { value: "5:03", unit: "/km" });
  assert.deepEqual(c.stats.map((x) => x.text), ["25:13", "official", "target 4:20"]);
  assert.equal(c.footer, "Centennial parkrun, in its place");
  assert.equal(c.state, "run");
  assert.equal(c.runId, "i218378169");
});

test("a short Quality run says how many reps it had", () => {
  const c = card(build(), "i212338627");
  assert.deepEqual(c.stats.map((x) => x.text), ["2 of 3 reps", "target 4:20"]);
});

test("the Week 1 time trial has no pace, so it shows its km", () => {
  const c = card(build(), "i197510215");
  assert.equal(c.big?.unit, "km");
});

test("Week 10 has a Bagels Run on its Tuesday and no Quality Session", () => {
  const cards = build();
  assert.equal(cards.some((c) => c.key === "w10-quality"), false);
  const bagels = card(cards, "w10-bagels");
  assert.equal(bagels.date, "2026-12-15");
  assert.equal(bagels.title, "Bagels Run, optional");
  assert.equal(bagels.when, "Tue 15 Dec");
  assert.equal(bagels.footer, "Moderate, with the run club.");
});

test("Weeks with no Bagels Run dates get no Bagels card", () => {
  const cards = build();
  assert.equal(cards.some((c) => c.key === "w0-bagels"), false);
  assert.equal(cards.some((c) => c.key === "w17-bagels"), false);
});

test("Week 16 has no Quality Session card", () => {
  assert.equal(build().some((c) => c.week === 16 && c.kind === "quality"), false);
});

test("Osaka is one race card on race day, with its distance", () => {
  const races = build().filter((c) => c.kind === "race");
  assert.equal(races.length, 1);
  assert.equal(races[0].date, "2027-02-28");
  assert.deepEqual(races[0].big, { value: "42.2", unit: "km" });
});

test("two runs on one day sit in the order they started", () => {
  const parkrun = sessions.find((s) => s.id === "i218378169")!;
  const twin: SessionRow = { ...parkrun, id: "twin", type: "easy", official: null };
  const runs = [parkrun, twin];
  const early = build(undefined, new Map([["i218378169", "2026-12-05T07:00:00"], ["twin", "2026-12-05T08:00:00"]]), runs);
  const late = build(undefined, new Map([["i218378169", "2026-12-05T08:00:00"], ["twin", "2026-12-05T07:00:00"]]), runs);
  const dayOf = (cards: PlanCard[]) => cards.filter((c) => c.date === "2026-12-05" && c.state === "run").map((c) => c.key);
  assert.deepEqual(dayOf(early), ["i218378169", "twin"]);
  assert.deepEqual(dayOf(late), ["twin", "i218378169"]);
});

test("the cards are in date order", () => {
  const dates = build().map((c) => c.date);
  assert.deepEqual([...dates].sort(), dates);
});

test("the open card is today's run, or else the next planned card", () => {
  const today = build("2026-12-13");
  assert.equal(today[openIndex(today, "2026-12-13")].key, "i221908914");
  const after = build("2026-12-14");
  const next = after[openIndex(after, "2026-12-14")];
  assert.equal(next.state, "planned");
  const firstPlanned = after.find((c) => c.state === "planned" && c.date >= "2026-12-14");
  assert.equal(next, firstPlanned);
});

test("a day centres the first card on or after it", () => {
  const cards = build();
  const i = cardIndexForDay(cards, "2026-12-16");
  assert.ok(cards[i].date >= "2026-12-16");
  assert.ok(i === 0 || cards[i - 1].date < "2026-12-16");
  assert.equal(cardIndexForDay(cards, "2099-01-01"), cards.length - 1);
});

test("no card has a dash or a middle dot in its text", () => {
  for (const c of build()) {
    for (const text of [c.title, c.when, ...c.stats.map((x) => x.text), c.footer, c.chip ?? ""]) {
      if (text === undefined) continue; // Osaka's name is missing until the Sync adds it (plan.json predates it)
      assert.doesNotMatch(text, /[—·]/, text);
    }
  }
});

test("a planned session's words leave out what the big number already shows", () => {
  assert.equal(sessionWithoutPace("2 × 12 min @ threshold, 3 min rest"), "2 × 12 min, 3 min rest");
  assert.equal(sessionWithoutPace("20 min @ threshold"), "20 min");
  assert.equal(longWithoutKm("15 km easy"), "Easy");
  assert.equal(longWithoutKm("18 km @ 7:00–7:15"), "7:00–7:15 /km");
});

test("Osaka's start reads as a 12-hour clock", () => {
  assert.equal(clock12("09:15"), "9:15 am");
  assert.equal(clock12("13:05"), "1:05 pm");
  assert.equal(clock12("00:30"), "12:30 am");
});
