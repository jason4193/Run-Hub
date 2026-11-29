import type { LatLng } from "../types/snapshot";

const M_PER_DEG = (Math.PI / 180) * 6_371_000;

/**
 * Drops every point that lies within `toleranceM` metres of the line through the
 * points kept around it (Douglas–Peucker). The first and last points always stay.
 * Distances are flat metres around the first point, close enough over one run.
 */
export function simplifyRoute(latlngs: LatLng[], toleranceM: number): LatLng[] {
  const n = latlngs.length;
  if (n < 3) return latlngs.slice();
  const cosLat = Math.cos((latlngs[0][0] * Math.PI) / 180);
  const x = latlngs.map((p) => p[1] * M_PER_DEG * cosLat);
  const y = latlngs.map((p) => p[0] * M_PER_DEG);
  const keep = new Uint8Array(n);
  keep[0] = keep[n - 1] = 1;
  const limit = toleranceM * toleranceM;
  const spans: [number, number][] = [[0, n - 1]];
  while (spans.length > 0) {
    const [a, b] = spans.pop()!;
    const dx = x[b] - x[a];
    const dy = y[b] - y[a];
    const len = dx * dx + dy * dy;
    let far = -1;
    let farDist = limit;
    for (let i = a + 1; i < b; i++) {
      // Nearest point on the segment a–b; a loop's start and end are one point.
      const t = len > 0 ? Math.min(1, Math.max(0, ((x[i] - x[a]) * dx + (y[i] - y[a]) * dy) / len)) : 0;
      const ex = x[a] + t * dx - x[i];
      const ey = y[a] + t * dy - y[i];
      const dist = ex * ex + ey * ey;
      if (dist > farDist) {
        far = i;
        farDist = dist;
      }
    }
    if (far < 0) continue;
    keep[far] = 1;
    spans.push([a, far], [far, b]);
  }
  return latlngs.filter((_, i) => keep[i] === 1);
}
