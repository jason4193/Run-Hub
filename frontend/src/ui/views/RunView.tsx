import type { SnapshotActivity } from "../../types/snapshot";
import { formatRunDate } from "../../lib/format";

export interface RunViewProps {
  activity: SnapshotActivity;
  onBack: () => void;
}

export default function RunView({ activity, onBack }: RunViewProps) {
  return (
    <section className="view">
      <button type="button" className="back-button" aria-label="Back" onClick={onBack}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"
          strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M15 5l-7 7 7 7" />
        </svg>
      </button>
      <h1 className="view__title">{activity.name}</h1>
      <p className="view__meta">{formatRunDate(activity.startDateLocal)}</p>
      <p className="view__note">The run's Plan card, details, splits and heart-rate zones arrive in #41.</p>
    </section>
  );
}
