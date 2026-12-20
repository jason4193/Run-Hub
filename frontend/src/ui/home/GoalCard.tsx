import { testLine, type GoalState } from "../../lib/home";
import { formatRunDate } from "../../lib/format";
import type { PlanFile, WeekRow } from "../../types/training";
import WeekTicks from "./WeekTicks";

const km = (x: number): string => (Number.isInteger(x) ? String(x) : x.toFixed(1));

export interface GoalCardProps {
  plan: PlanFile;
  state: Exclude<GoalState, null>;
  week: WeekRow | null;
  today: string;
}

export default function GoalCard({ plan, state, week, today }: GoalCardProps) {
  const { osaka, four_lap } = plan.goals;
  const test = testLine(four_lap.name, four_lap.date, today);
  const hours = Math.round(osaka.goal_finish_s / 360) / 10;
  return (
    <article className="home-card goal-card">
      <p className="home-card__eyebrow">{state.kind === "race-day" ? osaka.name : `Days to the ${osaka.name}`}</p>
      {state.kind === "race-day" ? (
        <p className="home-card__big"><span className="home-card__number home-card__number--text">Race day</span></p>
      ) : (
        <p className="home-card__big">
          <span className="home-card__number">{state.days}</span>
          <span className="home-card__unit">{state.days === 1 ? "day" : "days"}</span>
        </p>
      )}
      <p className="home-card__line">{formatRunDate(osaka.date)}</p>
      <p className="home-card__line">Goal: under {hours} h</p>
      {test && <p className="home-card__small">{test}</p>}
      {week && (
        <div className="this-week">
          <p className="home-card__eyebrow">This week, Week {week.n}</p>
          <p className="this-week__km">
            <span className="this-week__km-value">{km(week.km.actual)}</span> / {km(week.km.planned)} km
          </p>
          <div className="km-bar" role="img" aria-label={`${km(week.km.actual)} of ${km(week.km.planned)} km`}>
            <div className="km-bar__fill" style={{ width: `${Math.min(100, (week.km.actual / week.km.planned) * 100)}%` }} />
          </div>
          <WeekTicks week={week} />
        </div>
      )}
    </article>
  );
}
