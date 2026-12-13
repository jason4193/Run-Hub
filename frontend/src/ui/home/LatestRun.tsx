import { runTitle } from "../../lib/home";
import { formatPaceFromSpeed } from "../../lib/format";
import { thumbPath } from "../../lib/thumb";
import { whenLabel } from "../../lib/today";
import type { SnapshotActivity } from "../../types/snapshot";
import type { PlanFile, SessionRow } from "../../types/training";

export interface LatestRunProps {
  run: SnapshotActivity;
  session: SessionRow | null;
  plan: PlanFile;
  today: string;
}

export default function LatestRun({ run, session, plan, today }: LatestRunProps) {
  const title = session
    ? runTitle(session.type, session.name ?? run.name, { fourLap: plan.goals.four_lap.name, osaka: plan.goals.osaka.name })
    : run.name;
  const hr = session?.avg_hr_bpm ?? null;
  return (
    <section className="home-section">
      <p className="home-card__eyebrow">Latest run</p>
      <a className="latest-run" href={`#run-${run.id}`}>
        <svg className="route-thumb" viewBox="0 0 64 64" width="64" height="64" aria-hidden="true">
          <path d={thumbPath(run.latlngs, 64, 6)} />
        </svg>
        <span className="latest-run__body">
          <span className="latest-run__title">{title}, {whenLabel(run.startDateLocal, today)}</span>
          <span className="latest-run__metrics">
            <span className="m-dist">{(run.distance / 1000).toFixed(2)} km</span>
            <span className="m-pace">{formatPaceFromSpeed(run.pace)} /km</span>
            <span className="m-hr">{hr === null ? "not logged" : `${hr} bpm`}</span>
          </span>
        </span>
      </a>
    </section>
  );
}
