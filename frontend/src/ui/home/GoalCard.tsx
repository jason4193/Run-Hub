import { easyCount, easyRing, ring, testLine, type GoalState, type Ring } from "../../lib/home";
import { formatRunDate } from "../../lib/format";
import type { PlanFile, WeekRow } from "../../types/training";

const RING_WORD: Record<Ring, string> = { todo: "to do", partial: "partial", done: "done" };
const km = (x: number): string => (Number.isInteger(x) ? String(x) : x.toFixed(1));

function Tick({ label, state }: { label: string; state: Ring }) {
  return (
    <li className="tick" data-ring={state}>
      <span className="tick__icon" aria-hidden="true">{state === "done" ? "✓" : ""}</span>
      <span>{label}</span>
      <span className="sr-only">, {RING_WORD[state]}</span>
    </li>
  );
}

export interface GoalCardProps {
  plan: PlanFile;
  state: Exclude<GoalState, null>;
  week: WeekRow | null;
  today: string;
}

export default function GoalCard({ plan, state, week, today }: GoalCardProps) {
  const { osaka, four_lap } = plan.goals;
  const test = testLine(four_lap.name, four_lap.date, today);
  const easy = week ? easyCount(week) : null;
  const hours = Math.round(osaka.goal_finish_s / 360) / 10;
  return (
    <article className="home-card goal-card">
      <p className="home-card__eyebrow">{osaka.name}</p>
      {state.kind === "race-day" ? (
        <p className="home-card__big"><span className="home-card__number home-card__number--text">Race day</span></p>
      ) : (
        <p className="home-card__big">
          <span className="home-card__number">{state.days}</span>
          <span className="home-card__unit">{state.days === 1 ? "day" : "days"}</span>
        </p>
      )}
      <p className="home-card__line">{formatRunDate(osaka.date)}</p>
      <p className="home-card__line">Under {hours} h, together</p>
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
          <ul className="this-week__ticks">
            {week.quality && <Tick label="Quality" state={ring(week.quality.status)} />}
            <Tick label="Long" state={ring(week.long.status)} />
            {easy && <Tick label={`Easy ${easy.done}/${easy.target}`} state={easyRing(easy)} />}
          </ul>
        </div>
      )}
    </article>
  );
}
