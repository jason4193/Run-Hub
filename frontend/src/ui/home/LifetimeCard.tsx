import { clock } from "../../lib/home";
import { formatPace } from "../../lib/format";
import { countPlaces } from "../../lib/places";
import { computeLifetimeStats } from "../../lib/stats";
import type { ActivitiesSnapshot, PaceCurveSnapshot } from "../../types/snapshot";

const EFFORTS = ["1 km", "5 km", "10 km", "Half"];

export default function LifetimeCard({ snapshot, paceCurve }: { snapshot: ActivitiesSnapshot; paceCurve: PaceCurveSnapshot }) {
  const stats = computeLifetimeStats(snapshot);
  const places = countPlaces(snapshot.activities.flatMap((a) => (a.latlngs.length > 0 ? [a.latlngs[0]] : [])));
  const efforts = paceCurve.pace.filter((e) => EFFORTS.includes(e.label));
  return (
    <article className="home-card lifetime-card">
      <p className="home-card__eyebrow">Lifetime</p>
      <p className="home-card__big">
        <span className="home-card__number">{(stats.totalDistanceM / 1000).toFixed(1)}</span>
        <span className="home-card__unit">km</span>
      </p>
      <ul className="lifetime-card__stats">
        <li><span className="stat__value">{stats.totalRuns}</span><span className="stat__label">runs</span></li>
        <li><span className="stat__value stat__value--time">{Math.floor(stats.totalMovingTimeS / 3600)}</span><span className="stat__label">hours</span></li>
        <li><span className="stat__value">{places}</span><span className="stat__label">places</span></li>
      </ul>
      <table className="efforts">
        <tbody>
          {efforts.map((e) => (
            <tr key={e.label}>
              <th scope="row">{e.label}</th>
              <td className="efforts__time">{clock(e.timeSeconds)}</td>
              <td className="efforts__pace">{formatPace(e.paceSecPerKm)} /km</td>
            </tr>
          ))}
        </tbody>
      </table>
    </article>
  );
}
