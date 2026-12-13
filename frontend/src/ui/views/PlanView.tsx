import { useMemo, useState } from "react";
import { currentWeek } from "../../lib/home";
import { buildCards, cardIndexForDay, changedText, clampDay, monthGrid, openIndex, passCondition, stepMonth, stepWeek } from "../../lib/plan";
import type { Stop } from "../../lib/sheet";
import type { Loaded } from "../../lib/useLoaded";
import { shortDate, sydneyToday } from "../../lib/today";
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
const VERDICT_WORD: Record<string, string> = { fail: "Failed", pass: "Passed" };

/** The Plan tab (docs/DESIGN.md §6.2): a month calendar over a strip of run and session cards, then the Plan's text. */
export default function PlanView({ plan, weeks, sessions, activities, stop, wide, reducedMotion }: PlanViewProps) {
  const today = sydneyToday(new Date());
  // `index` and `selected` are set together; until the first move both follow the card the Plan opens on.
  const [index, setIndex] = useState<number | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [month, setMonth] = useState<string | null>(null);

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

  const planData = plan.data;
  const weekRows = weeks.data.weeks;
  const first = weekRows[0].from;
  const last = weekRows[weekRows.length - 1].to;
  const cur = index ?? (cards.length > 0 ? openIndex(cards, today) : 0);
  const day = selected ?? clampDay(cards[cur]?.date ?? today, first, last);
  const monthMode = wide || stop === "full";
  // The month on show follows the selected day only once that day leaves its grid.
  const shown = month !== null && monthGrid(month).some((row) => row.includes(day)) ? month : `${day.slice(0, 7)}-01`;
  const week = currentWeek(weekRows, day);
  const weekPlan = week ? planData.weeks.find((w) => w.n === week.n) : undefined;
  const { four_lap: fourLap } = planData.goals;

  const onSelect = (next: string): void => {
    setSelected(next);
    setMonth(shown);
    setIndex(cardIndexForDay(cards, next));
  };
  const onStep = (dir: -1 | 1): void => {
    if (monthMode) {
      const next = clampDay(stepMonth(shown, dir), first, last);
      setSelected(next);
      setMonth(`${next.slice(0, 7)}-01`);
      setIndex(cardIndexForDay(cards, next));
    } else {
      onSelect(clampDay(stepWeek(day, dir), first, last));
    }
  };
  const onCentre = (i: number): void => {
    setIndex(i);
    setSelected(cards[i].date);
    // A swipe on the strip shows the card's own month; only a tap on the calendar keeps the grid still.
    setMonth(`${cards[i].date.slice(0, 7)}-01`);
  };

  return (
    <section className="view plan" aria-label="Plan">
      <PlanCalendar
        cards={cards}
        selected={day}
        month={shown}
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

      {week && weekPlan && weekPlan.notes.length > 0 && (
        <section className="home-section" aria-label={`Week ${week.n} notes`}>
          <p className="home-card__eyebrow">Week {week.n} notes</p>
          <ul className="plan-list">
            {weekPlan.notes.map((note, i) => <li key={i}>{note}</li>)}
          </ul>
        </section>
      )}

      <section className="home-section" aria-label="Checkpoints">
        {Object.entries(planData.checkpoints).map(([key, cp]) => (
          <article key={key} className="plan-checkpoint">
            <p className="home-card__eyebrow">Checkpoint {key}, Week {cp.week}</p>
            <p className="home-card__line">{passCondition(cp.pass)}</p>
            {cp.verdict !== null && (
              <>
                <span className="plan-chip" data-verdict={cp.verdict}>{VERDICT_WORD[cp.verdict] ?? cp.verdict}</span>
                <p className="home-card__small">
                  Changed: {changedText(cp.verdict === "fail" ? cp.fail : cp.pass)}
                </p>
              </>
            )}
            {cp.note && <p className="home-card__small">{cp.note}</p>}
          </article>
        ))}
      </section>

      <section className="home-section" aria-label={fourLap.name}>
        <p className="home-card__eyebrow">{fourLap.name}</p>
        <p className="home-card__line">
          {fourLap.date !== undefined
            ? shortDate(fourLap.date)
            : fourLap.postponed ? `Postponed until ${fourLap.postponed}` : "Postponed"}
        </p>
        <p className="home-card__line">
          Test Pace {fourLap.pace} /km
          {fourLap.pace_status && <span className="plan-chip"> {fourLap.pace_status}</span>}
        </p>
        {fourLap.pace_rule && (
          <details className="plan-details">
            <summary>Pace rule</summary>
            <p>{fourLap.pace_rule}</p>
          </details>
        )}
      </section>

      <details className="plan-details home-section">
        <summary>Standing rules</summary>
        {Object.entries(planData.rules).map(([key, rule]) => (
          <section key={key} className="plan-rule">
            <p className="home-card__eyebrow">{rule.title}</p>
            <ul className="plan-list">
              {rule.lines.map((line, i) => <li key={i}>{line}</li>)}
            </ul>
          </section>
        ))}
      </details>
    </section>
  );
}
