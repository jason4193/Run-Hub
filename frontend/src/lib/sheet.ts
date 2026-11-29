// The phone sheet's three stops and how it settles (docs/DESIGN.md §2.1).
// A position is the sheet's top edge in px from the top of the viewport.

/** Top of the screen to the bottom. */
export const STOPS = ["full", "middle", "low"] as const;
export type Stop = (typeof STOPS)[number];
export type StopPositions = Record<Stop, number>;

export const FULL_GAP_PX = 12;
/** Middle never sits lower than this share of the screen height. */
export const MIDDLE_FRACTION = 0.45;
/** Middle never sits higher than this, so a strip of map always shows. */
export const MIN_MAP_FRACTION = 0.2;
/** Middle shows this much content under the header: Home's compact phone card row with its dots. */
export const MIDDLE_CONTENT_PX = 314;
/** Matches `--sheet-header-h` in app.css. */
export const SHEET_HEADER_PX = 72;
/** Low folds the sheet behind the tab bar: only the grab handle strip shows. */
export const LOW_VISIBLE_PX = 32;
/** The 64 px tab bar plus the 20 px gap under it. */
export const TAB_BAR_SPACE_PX = 84;
/** A release at least this fast (px per ms) is a flick. */
export const FLICK_PX_PER_MS = 0.5;

export function stopPositions(viewportHeight: number, safeTop: number, safeBottom: number): StopPositions {
  const full = safeTop + FULL_GAP_PX;
  const low = Math.max(full, viewportHeight - safeBottom - TAB_BAR_SPACE_PX - LOW_VISIBLE_PX);
  const tabBarTop = viewportHeight - safeBottom - TAB_BAR_SPACE_PX;
  const fitsContent = tabBarTop - SHEET_HEADER_PX - MIDDLE_CONTENT_PX;
  const wanted = Math.min(
    Math.round(viewportHeight * MIDDLE_FRACTION),
    Math.max(Math.round(viewportHeight * MIN_MAP_FRACTION), fitsContent),
  );
  const middle = Math.min(low, Math.max(full, wanted));
  return { full, middle, low };
}

/** `velocity` is px per ms, positive when moving down. */
export function settleStop(positions: StopPositions, y: number, velocity: number): Stop {
  if (velocity <= -FLICK_PX_PER_MS) {
    const above = STOPS.filter((s) => positions[s] < y);
    return above.length > 0 ? above[above.length - 1] : "full";
  }
  if (velocity >= FLICK_PX_PER_MS) {
    const below = STOPS.filter((s) => positions[s] > y);
    return below.length > 0 ? below[0] : "low";
  }
  let best: Stop = "middle";
  let bestDistance = Infinity;
  for (const s of STOPS) {
    const d = Math.abs(positions[s] - y);
    if (d < bestDistance) {
      bestDistance = d;
      best = s;
    }
  }
  return best;
}
