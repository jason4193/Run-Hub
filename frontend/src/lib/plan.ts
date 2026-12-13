// The Plan tab's calendar and day rules (docs/DESIGN.md §6.2). Pure: every date is a
// YYYY-MM-DD string, and the maths runs in UTC like lib/today.ts, never local time.
import { utc } from "./today.ts";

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
