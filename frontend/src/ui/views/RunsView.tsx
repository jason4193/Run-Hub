import type { SnapshotActivity } from "../../types/snapshot";
import { formatRunDate } from "../../lib/format";

export default function RunsView({ activities }: { activities: SnapshotActivity[] }) {
  return (
    <section className="view">
      <h1 className="view__title">Runs</h1>
      <p className="view__note">Every run, newest first. Grouping by Week arrives in #41.</p>
      <ul className="run-list">
        {activities.map((a) => (
          <li key={a.id}>
            <a className="run-list__row" href={`#run-${a.id}`}>
              <span className="run-list__name">{a.name}</span>
              <span className="run-list__date">{formatRunDate(a.startDateLocal)}</span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
