import type { SnapshotActivity } from "../types/snapshot";

/** A camera pose for deck.gl's MapView (docs/DESIGN.md §3.5). */
export interface ViewStateKeyframe {
  longitude: number;
  latitude: number;
  zoom: number;
  pitch: number;
  bearing: number;
}

/**
 * Sydney CBD [lng, lat]. The snapshot spans the whole country (travel/race runs),
 * so fitting every activity zooms out to a continent view. The site is "over
 * Sydney", so we always frame the CBD; out-of-town runs simply fall outside it.
 */
const SYDNEY_CBD: [number, number] = [151.2093, -33.8688];

/** Base zoom that comfortably shows inner-Sydney runs around the CBD. */
const BASE_ZOOM = 12.4;

/** The resting camera: an oblique framing pinned to Sydney CBD (docs/DESIGN.md §3.5). */
export function initialViewState(): ViewStateKeyframe {
  const [longitude, latitude] = SYDNEY_CBD;
  return { longitude, latitude, zoom: BASE_ZOOM - 0.4, pitch: 48, bearing: -22 };
}

/** A run's [[minLng, minLat], [maxLng, maxLat]], or null when it has no points. */
export function routeBounds(a: SnapshotActivity): [[number, number], [number, number]] | null {
  let minLng = Infinity;
  let minLat = Infinity;
  let maxLng = -Infinity;
  let maxLat = -Infinity;
  for (const [lat, lng] of a.latlngs) {
    if (lat < minLat) minLat = lat;
    if (lat > maxLat) maxLat = lat;
    if (lng < minLng) minLng = lng;
    if (lng > maxLng) maxLng = lng;
  }
  if (!Number.isFinite(minLat) || !Number.isFinite(minLng)) return null;
  return [[minLng, minLat], [maxLng, maxLat]];
}
