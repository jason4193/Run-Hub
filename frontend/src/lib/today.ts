// Today and dates for Home (docs/CONTEXT.md "Today"): always the Australia/Sydney
// calendar date, never the device's time zone, so the page is right from Osaka too.

const SYDNEY = new Intl.DateTimeFormat("en-AU", {
  timeZone: "Australia/Sydney", year: "numeric", month: "2-digit", day: "2-digit",
});
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const DAY_MS = 86_400_000;

/** The Sydney date at `now`, as YYYY-MM-DD. */
export function sydneyToday(now: Date): string {
  const part = (type: string): string => SYDNEY.formatToParts(now).find((p) => p.type === type)?.value ?? "";
  return `${part("year")}-${part("month")}-${part("day")}`;
}

const utc = (iso: string): number => Date.UTC(Number(iso.slice(0, 4)), Number(iso.slice(5, 7)) - 1, Number(iso.slice(8, 10)));

/** Calendar days from `from` to `to` (YYYY-MM-DD): positive when `to` is later. */
export function daysBetween(from: string, to: string): number {
  return Math.round((utc(to) - utc(from)) / DAY_MS);
}

/** YYYY-MM-DD → "Sat 28 Nov". */
export function shortDate(iso: string): string {
  const d = new Date(utc(iso));
  return `${WEEKDAYS[d.getUTCDay()]} ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`;
}

/** When a run started, from its local start ("2026-11-29T07:39:43") and Today. */
export function whenLabel(startDateLocal: string, today: string): string {
  const day = startDateLocal.slice(0, 10);
  const gap = daysBetween(day, today);
  if (gap === 0) {
    const hour = Number(startDateLocal.slice(11, 13));
    return hour < 12 ? "this morning" : hour < 17 ? "this afternoon" : "this evening";
  }
  if (gap === 1) return "yesterday";
  return shortDate(day);
}
