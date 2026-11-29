import type { LatLng } from "../types/snapshot";

const EARTH_RADIUS_KM = 6371;
/** Runs that start this close to a Place's first run belong to it (docs/CONTEXT.md "Place"). */
export const PLACE_RADIUS_KM = 50;

function distanceKm(a: LatLng, b: LatLng): number {
  const rad = Math.PI / 180;
  const dLat = (b[0] - a[0]) * rad;
  const dLng = (b[1] - a[1]) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a[0] * rad) * Math.cos(b[0] * rad) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** How many Places the runs started in, from each run's first point. */
export function countPlaces(starts: LatLng[]): number {
  const places: LatLng[] = [];
  for (const s of starts) {
    if (!places.some((p) => distanceKm(p, s) <= PLACE_RADIUS_KM)) places.push(s);
  }
  return places.length;
}
