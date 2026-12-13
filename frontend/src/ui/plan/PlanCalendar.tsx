import { useRef } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import { currentWeek } from "../../lib/home";
import { addDays, monthGrid, monthLabel, stepMonth, stepWeek, weekLabel, type PlanCard } from "../../lib/plan";
import { shortDate } from "../../lib/today";
import type { WeekRow } from "../../types/training";

const WEEKDAYS = ["M", "T", "W", "T", "F", "S", "S"];
/** Sideways travel that decides a swipe's axis, and the distance that turns it into a step. */
const AXIS_SLOP_PX = 6;
const STEP_PX = 40;

export interface PlanCalendarProps {
  cards: PlanCard[];
  selected: string;
  /** The month on show (any day in it). Tapping a greyed day of the next month keeps it, so the grid never jumps on a tap. */
  month: string;
  today: string;
  first: string;
  last: string;
  weeks: WeekRow[];
  monthMode: boolean;
  onSelect(day: string): void;
  onStep(dir: -1 | 1): void;
}

interface Swipe {
  pointerId: number;
  x: number;
  y: number;
  axis: "h" | "v" | null;
}

/** The Plan's month calendar (docs/DESIGN.md §6.2): one Week row, or the whole month folded around it. */
export default function PlanCalendar({
  cards, selected, month, today, first, last, weeks, monthMode, onSelect, onStep,
}: PlanCalendarProps) {
  const swipe = useRef<Swipe | null>(null);
  const week = currentWeek(weeks, selected);
  const rows = monthGrid(month);
  const current = rows.findIndex((row) => row.includes(selected));
  const shownMonth = month.slice(0, 7);

  // A step that would leave the Plan's range is disabled: a Week must end before `first`, or start after `last`.
  const stepped = (dir: -1 | 1) => (monthMode ? stepMonth(month, dir) : stepWeek(selected, dir));
  const prevOff = monthMode
    ? addDays(stepMonth(month, 1), -1) < first
    : stepped(-1) < first;
  const nextOff = stepped(1) > last;

  const onDown = (e: ReactPointerEvent<HTMLDivElement>): void => {
    swipe.current = { pointerId: e.pointerId, x: e.clientX, y: e.clientY, axis: null };
  };

  const onMove = (e: ReactPointerEvent<HTMLDivElement>): void => {
    const s = swipe.current;
    if (!s || s.pointerId !== e.pointerId) return;
    if (s.axis === null) {
      const dx = e.clientX - s.x;
      const dy = e.clientY - s.y;
      if (Math.abs(dx) <= AXIS_SLOP_PX && Math.abs(dy) <= AXIS_SLOP_PX) return;
      s.axis = Math.abs(dx) > Math.abs(dy) ? "h" : "v";
    }
    // A sideways swipe is the calendar's, so the sheet does not drag with it.
    if (s.axis === "h") e.stopPropagation();
  };

  const onUp = (e: ReactPointerEvent<HTMLDivElement>): void => {
    const s = swipe.current;
    swipe.current = null;
    if (!s || s.pointerId !== e.pointerId || s.axis !== "h") return;
    const dx = e.clientX - s.x;
    if (Math.abs(dx) > STEP_PX) onStep(dx < 0 ? 1 : -1);
  };

  const weekText = week ? weekLabel(week.n, week.from, week.to) : "";

  return (
    <div className="plan-cal">
      <div className="plan-cal__head">
        <button
          type="button"
          className="plan-cal__step"
          aria-label={monthMode ? "Previous month" : "Previous week"}
          disabled={prevOff}
          onClick={() => onStep(-1)}
        >
          ‹
        </button>
        <div className="plan-cal__label">
          <span className="plan-cal__week-label">{weekText}</span>
          <span className="plan-cal__month-label">{monthLabel(month)}</span>
        </div>
        <button
          type="button"
          className="plan-cal__step"
          aria-label={monthMode ? "Next month" : "Next week"}
          disabled={nextOff}
          onClick={() => onStep(1)}
        >
          ›
        </button>
      </div>
      <div className="plan-cal__weekdays" aria-hidden="true">
        {WEEKDAYS.map((d, i) => <span key={i}>{d}</span>)}
      </div>
      <div className="plan-cal__rows" onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
        {rows.map((row, i) => {
          const isCurrent = i === current;
          const cells = row.map((day) => {
            const outside = day < first || day > last;
            const todays = day === today;
            const isSelected = day === selected;
            const dayCards = cards.filter((c) => c.date === day);
            return (
              <button
                key={day}
                type="button"
                className="plan-cal__day"
                disabled={outside}
                aria-label={shortDate(day)}
                aria-pressed={isSelected}
                aria-current={todays ? "date" : undefined}
                data-selected={isSelected || undefined}
                data-other-month={day.slice(0, 7) !== shownMonth || undefined}
                onClick={() => onSelect(day)}
              >
                <span className="plan-cal__num" data-today={todays || undefined}>{Number(day.slice(8))}</span>
                {dayCards.map((c) => (
                  <span key={c.key} className="plan-cal__bar" data-kind={c.kind} data-state={c.state}>
                    {c.barKm ?? ""}
                  </span>
                ))}
              </button>
            );
          });
          // Every row has the same box, so moving the selected Week never shifts a gap.
          return (
            <div key={i} className="plan-cal__fold" data-current={isCurrent || undefined}>
              <div className="plan-cal__row">{cells}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
