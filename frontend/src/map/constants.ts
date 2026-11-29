// Map / animation constants (docs/DESIGN.md §3).

/** Free CARTO dark vector style — no token, no browser secret (ADR 0002). */
export const CARTO_DARK =
  "https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json";

/** The single neon trail color, #D97059, as [r, g, b]. */
export const TRAIL_COLOR: [number, number, number] = [217, 112, 89];

/** Full animation loop length (ms). The clock wraps every LOOP_MS. */
export const LOOP_MS = 60_000;

/**
 * Comet tail length (ms). Short relative to a route's sweep window so each run
 * reads as a moving runner with a fading trail (deck.gl Trips style), not a
 * whole route lit at once (docs/DESIGN.md §3.3).
 */
export const TRAIL_LENGTH_MS = 9_000;

/** --route #FFB020, --start #3DDC84, --end #FF4D3D (docs/DESIGN.md §5.2). */
export const ROUTE_RGB: [number, number, number] = [255, 176, 32];
export const START_RGB: [number, number, number] = [61, 220, 132];
export const END_RGB: [number, number, number] = [255, 77, 61];

/** Still lines at about 40% strength, dimmed routes in One run at about 15% (tune by eye). */
export const STILL_ALPHA = 102;
export const DIM_ALPHA = 38;

/** One run's comet loops every 8 s with a 2.5 s tail. */
export const SINGLE_LOOP_MS = 8_000;
export const SINGLE_TRAIL_LENGTH_MS = 2_500;

/** Camera timings, and the margin around a run when One run flies to it. */
export const FLY_MS = 1_600;
export const PAD_EASE_MS = 600;
export const FIT_PADDING_PX = 40;
