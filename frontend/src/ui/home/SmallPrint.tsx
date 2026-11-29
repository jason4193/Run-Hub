import { freshness, syncText } from "../../lib/home";
import { daysBetween, sydneyToday } from "../../lib/today";
import type { ActivitiesSnapshot } from "../../types/snapshot";

export default function SmallPrint({ snapshot, now, today }: { snapshot: ActivitiesSnapshot; now: Date; today: string }) {
  const level = freshness(snapshot.generatedAt, now);
  const latest = snapshot.activities[0];
  const lastRunDays = latest ? daysBetween(latest.startDateLocal.slice(0, 10), today) : 0;
  return (
    <footer className="small-print">
      <p>
        <span className="small-print__badge" data-level={level} aria-hidden="true" />
        {syncText(level, sydneyToday(new Date(snapshot.generatedAt)), lastRunDays)}
      </p>
      <p>
        Data from intervals.icu.{" "}
        <a href="https://github.com/jason4193/Run-Hub" target="_blank" rel="noreferrer">Source on GitHub</a>
      </p>
    </footer>
  );
}
