// The Plan tab's calendar and day rules (docs/DESIGN.md §6.2). Pure: every date is a
// YYYY-MM-DD string, and the maths runs in UTC like lib/today.ts, never local time.
import { utc, shortDate } from "./today.ts";
import { currentWeek, runTitle } from "./home.ts";
import type { PlanFile, SessionRow, SessionType, WeekRow } from "../types/training.ts";

const DAY_MS = 86_400_000;
const WEEKDAY_NAMES = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const MONTHS_LONG = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const MONTHS_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const isoOf = (ms: number): string => new Date(ms).toISOString().slice(0, 10);
const parts = (iso: string) => ({ y: Number(iso.slice(0, 4)), m: Number(iso.slice(5, 7)) - 1, d: Number(iso.slice(8, 10)) });

/** YYYY-MM-DD plus n days. */
export function addDays(iso: string, n: number): string {
  return isoOf(utc(iso) + n * DAY_MS);
}

/** The Suggested Day in a Week: the Friday for a Quality Session, the Sunday for a Long Run. `weekFrom` is a Monday. */
export function suggestedDay(weekFrom: string, kind: "quality" | "long"): string {
  return addDays(weekFrom, kind === "quality" ? 4 : 6);
}

/** The day of a Week named "Mon" to "Sun". */
export function weekdayDay(weekFrom: string, weekday: string): string {
  return addDays(weekFrom, WEEKDAY_NAMES.indexOf(weekday));
}

/** A planned day's state: missed only once its Week is over; mid-Week it is not yet run. */
export function plannedState(day: string, weekTo: string, today: string): "planned" | "notyet" | "missed" {
  if (weekTo < today) return "missed";
  if (day < today) return "notyet";
  return "planned";
}

/** The HR cap on a date: the last cap that has started by then; null before the first. */
export function hrCapOn(caps: { from: string; bpm: number }[], date: string): number | null {
  let bpm: number | null = null;
  for (const cap of caps) if (cap.from <= date) bpm = cap.bpm;
  return bpm;
}

/** The text before the first "->", trimmed. */
export function passCondition(text: string): string {
  return text.split("->")[0].trim();
}

/** The text after the first "->", trimmed, with its first letter upper case. Text with no arrow is returned trimmed. */
export function changedText(text: string): string {
  const at = text.indexOf("->");
  if (at === -1) return text.trim();
  const rest = text.slice(at + 2).trim();
  return rest.charAt(0).toUpperCase() + rest.slice(1);
}

/** The rows of the month holding `day`, Monday first, from the Monday on or before the 1st to the Sunday on or after the last day. */
export function monthGrid(day: string): string[][] {
  const { y, m } = parts(day);
  const first = Date.UTC(y, m, 1);
  const daysInMonth = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  const lastDow = new Date(Date.UTC(y, m, daysInMonth)).getUTCDay();
  const leading = (new Date(first).getUTCDay() + 6) % 7;
  const trailing = (6 - ((lastDow + 6) % 7) + 7) % 7;
  const total = leading + daysInMonth + trailing;
  const cells: string[] = [];
  for (let i = 0; i < total; i++) cells.push(isoOf(first + (i - leading) * DAY_MS));
  const rows: string[][] = [];
  for (let i = 0; i < cells.length; i += 7) rows.push(cells.slice(i, i + 7));
  return rows;
}

/** "December 2026". */
export function monthLabel(day: string): string {
  const { y, m } = parts(day);
  return `${MONTHS_LONG[m]} ${y}`;
}

/** "Week 9, 7–13 Dec", or across two months "Week 8, 30 Nov–6 Dec". */
export function weekLabel(n: number, from: string, to: string): string {
  const a = parts(from);
  const b = parts(to);
  const end = `${b.d} ${MONTHS_SHORT[b.m]}`;
  const start = a.m === b.m ? `${a.d}` : `${a.d} ${MONTHS_SHORT[a.m]}`;
  return `Week ${n}, ${start}–${end}`;
}

/** The day held inside the Plan's first..last range. */
export function clampDay(day: string, first: string, last: string): string {
  if (day < first) return first;
  if (day > last) return last;
  return day;
}

/** The day seven days on or back. */
export function stepWeek(day: string, dir: -1 | 1): string {
  return addDays(day, 7 * dir);
}

/** The 1st of the previous or next month. */
export function stepMonth(day: string, dir: -1 | 1): string {
  const { y, m } = parts(day);
  return isoOf(Date.UTC(y, m + dir, 1));
}

export type CardKind = "quality" | "long" | "easy" | "bagels" | "race";
export type CardState = "run" | "planned" | "notyet" | "missed";

/** One card in the Plan's strip: a run since the Plan began, or a planned session still to come. */
export interface PlanCard {
  key: string; // the session id for a run; the block id for a planned one ("w10-long", "w10-bagels")
  date: string;
  week: number; // Week n
  kind: CardKind; // colour: quality --c-eff, long --c-dist, easy/bagels --muted, race --volt
  state: CardState;
  runId: string | null; // set for a run: the card links to `#run-<id>`
  title: string;
  when: string;
  big: { value: string; unit: string } | null;
  stats: Stat[]; // one line, its parts spaced apart; empty for most planned cards
  footer: string;
  chip: string | null; // "Over HR cap"
  barKm: string | null; // text inside the day's bar in the calendar; null = an empty bar
}

/** A part of a card's stats line, in its metric colour (docs/DESIGN.md §5). */
export interface Stat {
  text: string;
  tone: "fg" | "muted" | "pace" | "hr" | "time";
}

const cap = (t: string): string => t.charAt(0).toUpperCase() + t.slice(1);

/** "2 × 12 min @ threshold, 3 min rest" → "2 × 12 min, 3 min rest": the pace is the card's big number. */
export function sessionWithoutPace(text: string): string {
  return text.replace(/ @ [^,]+/, "");
}

/** "18 km easy" → "Easy", "18 km @ 7:00–7:15" → "7:00–7:15 /km": the km is the card's big number. */
export function longWithoutKm(text: string): string {
  const rest = text.replace(/^[\d.]+ km\s*/, "");
  return rest.startsWith("@ ") ? `${rest.slice(2)} /km` : cap(rest);
}

/** "09:15" → "9:15 am". */
export function clock12(hhmm: string): string {
  const h = Number(hhmm.slice(0, 2));
  return `${h % 12 === 0 ? 12 : h % 12}:${hhmm.slice(3, 5)} ${h < 12 ? "am" : "pm"}`;
}

const km1 = (m: number): string => (m / 1000).toFixed(1);
const kmPlan = (x: number): string => (Number.isInteger(x) ? String(x) : x.toFixed(1));

const RUN_KIND: Record<SessionType, CardKind> = {
  quality: "quality", test: "quality", long: "long", bagels: "bagels", race: "race", easy: "easy", unplanned: "easy",
};

/** The big number, stats and footer of a run, from its Week's Quality Session or Long Run. */
function runFields(s: SessionRow, w: WeekRow): Pick<PlanCard, "big" | "stats" | "footer"> {
  const q = w.quality;
  const target: Stat[] = q?.target_pace ? [{ text: `target ${q.target_pace}`, tone: "muted" }] : [];
  if (q !== null && q.run_id === s.id) {
    if (s.official) {
      return {
        big: { value: s.official.pace, unit: "/km" },
        stats: [{ text: s.official.time, tone: "time" }, { text: "official", tone: "muted" }, ...target],
        footer: `${q.substitute ?? s.official.event}, in its place`,
      };
    }
    if (q.avg_pace !== null) {
      // The spread only when every rep was run, so the line never runs out of room.
      const all = q.reps >= q.reps_planned;
      const stats: Stat[] = [
        { text: all ? `${q.reps} reps` : `${q.reps} of ${q.reps_planned} reps`, tone: "fg" },
        ...target,
        ...(all && q.spread_s !== null ? [{ text: `spread ${q.spread_s} s`, tone: "muted" as const }] : []),
      ];
      return { big: { value: q.avg_pace, unit: "/km avg" }, stats, footer: `Plan: ${q.text}` };
    }
  }
  const stats: Stat[] = [
    ...(s.pace ? [{ text: `${s.pace} /km`, tone: "pace" as const }] : []),
    s.avg_hr_bpm !== null ? { text: `${s.avg_hr_bpm} bpm`, tone: "hr" } : { text: "HR not logged", tone: "muted" },
  ];
  let footer = `Week ${w.n}`;
  if (q !== null && q.run_id === s.id) footer = `Plan: ${q.text}`;
  else if (w.long.run_id === s.id) footer = `Plan: ${w.long.text}`;
  else if (s.type === "bagels") footer = "Plan: Bagels Run";
  return { big: { value: km1(s.distance_m), unit: "km" }, stats, footer };
}

/** The Plan's cards: every run since the block started, and every planned session not yet run, in date order. */
export function buildCards(input: {
  plan: PlanFile;
  weeks: WeekRow[];
  sessions: SessionRow[];
  starts: Map<string, string>;
  today: string;
}): PlanCard[] {
  const { plan, weeks, sessions, starts, today } = input;
  const names = { fourLap: plan.goals.four_lap.name, osaka: plan.goals.osaka.name };
  const cards: PlanCard[] = [];

  for (const s of sessions) {
    if (s.date < plan.block.start) continue;
    const w = currentWeek(weeks, s.date);
    if (!w) continue;
    // The cap is for easy running (the Plan's rules): Easy and Long Runs, never the Bagels Run or a Quality Session.
    const held = s.type === "easy" || s.type === "long" || s.type === "unplanned";
    const overCap = s.under_cap === false && held ? hrCapOn(plan.block.hr_cap, s.date) : null;
    cards.push({
      key: s.id,
      date: s.date,
      week: w.n,
      kind: RUN_KIND[s.type],
      state: "run",
      runId: s.id,
      title: runTitle(s.type, s.name, names),
      when: s.date === today ? `${shortDate(s.date)}, today` : shortDate(s.date),
      ...runFields(s, w),
      ...(overCap !== null ? { chip: "Over HR cap", footer: `${overCap} bpm on this date` } : { chip: null }),
      barKm: km1(s.distance_m),
    });
  }

  const stateWord = (state: CardState): string =>
    state === "planned" ? ", planned" : state === "notyet" ? ", not run yet" : ", missed";
  const plannedFooter = (state: CardState, w: WeekRow): string =>
    state === "planned"
      ? `Any day of Week ${w.n} counts.`
      : state === "notyet"
        ? `Week ${w.n} ends ${w.to === today ? "today" : shortDate(w.to)}.`
        : `Not run in Week ${w.n}.`;

  for (const w of weeks) {
    const q = w.quality;
    if (q !== null && q.run_id === null && !(q.kind === "test" && plan.goals.four_lap.date === undefined)) {
      const day = suggestedDay(w.from, "quality");
      const state = plannedState(day, w.to, today);
      cards.push({
        key: `w${w.n}-quality`, date: day, week: w.n, kind: "quality", state, runId: null,
        title: `Quality Session${stateWord(state)}`,
        when: `Suggested ${shortDate(day)}`,
        big: q.target_pace ? { value: q.target_pace, unit: "/km" } : null,
        stats: [{ text: sessionWithoutPace(q.text), tone: "muted" }],
        footer: plannedFooter(state, w), chip: null, barKm: null,
      });
    }

    if (w.long.run_id === null) {
      if (w.long.kind === "race") {
        const o = plan.goals.osaka;
        cards.push({
          key: `w${w.n}-long`, date: o.date, week: w.n, kind: "race",
          state: plannedState(o.date, w.to, today), runId: null,
          title: o.name, when: `${shortDate(o.date)}, ${clock12(o.start)} start`,
          big: { value: kmPlan(o.distance_km), unit: "km" },
          stats: [{ text: `${o.pace} /km`, tone: "pace" }],
          footer: `Finish together, under ${o.goal_finish_s / 3600} h.`,
          chip: null, barKm: kmPlan(o.distance_km),
        });
      } else {
        const day = suggestedDay(w.from, "long");
        const state = plannedState(day, w.to, today);
        cards.push({
          key: `w${w.n}-long`, date: day, week: w.n, kind: "long", state, runId: null,
          title: `Long Run${stateWord(state)}`,
          when: `Suggested ${shortDate(day)}`,
          big: { value: kmPlan(w.long.planned_km), unit: "km" },
          stats: [{ text: longWithoutKm(w.long.text), tone: "muted" }],
          footer: plannedFooter(state, w), chip: null,
          barKm: kmPlan(w.long.planned_km),
        });
      }
    }

    if (w.bagels.status !== null && w.bagels.run_id === null) {
      const b = plan.block.bagels_run;
      const day = weekdayDay(w.from, b.weekday);
      const state = plannedState(day, w.to, today);
      cards.push({
        key: `w${w.n}-bagels`, date: day, week: w.n, kind: "bagels", state, runId: null,
        // Optional, and on a fixed weekday, so never "Suggested" and never "any day counts".
        title: `Bagels Run${state === "planned" ? ", optional" : stateWord(state)}`,
        when: shortDate(day),
        big: { value: kmPlan(b.distance_km), unit: "km" },
        stats: [],
        footer: state === "planned" ? `${cap(b.effort)}, with the run club.` : plannedFooter(state, w), chip: null,
        barKm: kmPlan(b.distance_km),
      });
    }
  }

  const order = (c: PlanCard): number => (c.state === "run" ? 0 : 1);
  const startOf = (c: PlanCard): string => starts.get(c.key) ?? c.key;
  cards.sort((a, b) =>
    a.date.localeCompare(b.date)
    || order(a) - order(b)
    || (a.state === "run" && b.state === "run" ? startOf(a).localeCompare(startOf(b)) : 0));
  return cards;
}

/** The card to open on: today's run, else the next planned card, else the last. */
export function openIndex(cards: PlanCard[], today: string): number {
  const run = cards.findIndex((c) => c.state === "run" && c.date === today);
  if (run !== -1) return run;
  const next = cards.findIndex((c) => c.state === "planned" && c.date >= today);
  if (next !== -1) return next;
  return cards.length - 1;
}

/** The first card on or after a day, else the last. */
export function cardIndexForDay(cards: PlanCard[], day: string): number {
  const i = cards.findIndex((c) => c.date >= day);
  return i === -1 ? cards.length - 1 : i;
}
