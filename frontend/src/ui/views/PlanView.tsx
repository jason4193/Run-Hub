import { useMemo, useState } from "react";
import { currentWeek } from "../../lib/home";
import { clampDay, buildCards, cardIndexForDay, openIndex, stepMonth, stepWeek } from "../../lib/plan";
import type { Stop } from "../../lib/sheet";
import type { Loaded } from "../../lib/useLoaded";
import { sydneyToday } from "../../lib/today";
import type { SnapshotActivity } from "../../types/snapshot";
import type { PlanFile, SessionsFile, WeeksFile } from "../../types/training";
import CardStrip from "../plan/CardStrip";
import PlanCalendar from "../plan/PlanCalendar";
import WeekTicks from "../home/WeekTicks";

export interface PlanViewProps {
  plan: Loaded<PlanFile>;
  weeks: Loaded<WeeksFile>;
  sessions: Loaded<SessionsFile>;
  activities: SnapshotActivity[];
  stop: Stop;
  wide: boolean;
  reducedMotion: boolean;
}

const km = (x: number): string => (Number.isInteger(x) ? String(x) : x.toFixed(1));

/** The Plan tab (docs/DESIGN.md §6.2): a month calendar over a strip of run and session cards. */
export default function PlanView({ plan, weeks, sessions, activities, stop, wide, reducedMotion }: PlanViewProps) {
  const today = sydneyToday(new Date());
  // `index` and `selected` are set together; until the first move both follow the card the Plan opens on.
  const [index, setIndex] = useState<number | null>(null);
  const [selected, setSelected] = useState<string | null>(null);

  const cards = useMemo(() => {
    if (!plan.data || !weeks.data || !sessions.data) return [];
    const starts = new Map(activities.map((a) => [a.id, a.startDateLocal]));
    return buildCards({ plan: plan.data, weeks: weeks.data.weeks, sessions: sessions.data.sessions, starts, today });
  }, [plan.data, weeks.data, sessions.data, activities, today]);

  if (!plan.data || !weeks.data || !sessions.data) {
    const failed = [plan, weeks, sessions].some((f) => f.error !== null);
    return failed
      ? <p className="home-error">The Plan could not be loaded. Try reloading the page.</p>
      : <div className="skeleton__block skeleton__block--card" role="status" aria-label="Loading" />;
  }

  const weekRows = weeks.data.weeks;
  const first = weekRows[0].from;
  const last = weekRows[weekRows.length - 1].to;
  const cur = index ?? (cards.length > 0 ? openIndex(cards, today) : 0);
  const day = selected ?? clampDay(cards[cur]?.date ?? today, first, last);
  const monthMode = wide || stop === "full";
  const week = currentWeek(weekRows, day);

  const onSelect = (next: string): void => {
    setSelected(next);
    setIndex(cardIndexForDay(cards, next));
  };
  const onStep = (dir: -1 | 1): void => {
    onSelect(clampDay(monthMode ? stepMonth(day, dir) : stepWeek(day, dir), first, last));
  };
  const onCentre = (i: number): void => {
    setIndex(i);
    setSelected(cards[i].date);
  };

  return (
    <section className="view plan" aria-label="Plan">
      <PlanCalendar
        cards={cards}
        selected={day}
        today={today}
        first={first}
        last={last}
        weeks={weekRows}
        monthMode={monthMode}
        onSelect={onSelect}
        onStep={onStep}
      />
      {week && (
        <div className="plan-week">
          <p className="plan-week__line">
            <span className="plan-week__title">Week {week.n}</span>
            <span className="plan-week__km">
              <span className="plan-week__actual">{km(week.km.actual)}</span> / {km(week.km.planned)} km
            </span>
          </p>
          <WeekTicks week={week} />
        </div>
      )}
      <CardStrip cards={cards} index={cur} reducedMotion={reducedMotion} onCentre={onCentre} />
    </section>
  );
}
