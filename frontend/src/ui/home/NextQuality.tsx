import { nextQuality, planTarget, qualityRanges } from "../../lib/home";
import { formatPace } from "../../lib/format";
import { shortDate } from "../../lib/today";
import type { PlanFile, WeekRow } from "../../types/training";

export default function NextQuality({ plan, weeks, today }: { plan: PlanFile; weeks: WeekRow[]; today: string }) {
  const next = nextQuality(weeks, today);
  if (!next) return null;
  const q = next.week.quality;
  if (!q) return null;
  const target = planTarget(plan, next.week.n);
  const ranges = target ? qualityRanges(target, q.target_pace_s_per_km, plan.block.lap_m) : null;
  const pace = q.target_pace !== null
    ? `${q.target_pace} /km`
    : target?.pace === "threshold" ? "Pace set after the time trial" : null;
  return (
    <section className="home-section">
      <p className="home-card__eyebrow">Next Quality Session, {next.when}</p>
      <div className="next-quality">
        <p className="next-quality__text">{q.text}</p>
        {q.kind === "test" && plan.goals.four_lap.date && <p className="next-quality__date">{shortDate(plan.goals.four_lap.date)}</p>}
        {pace && <p className="next-quality__pace">{pace}</p>}
        {ranges && <p className="next-quality__range">{formatPace(ranges.lap[0])}–{formatPace(ranges.lap[1])} per lap</p>}
        {ranges?.rep && <p className="next-quality__range">{formatPace(ranges.rep[0])}–{formatPace(ranges.rep[1])} per rep</p>}
      </div>
    </section>
  );
}
