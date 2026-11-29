import type { Layer } from "@deck.gl/core";
import { PathLayer, ScatterplotLayer } from "@deck.gl/layers";
import { TripsLayer } from "@deck.gl/geo-layers";
import type { Parameters } from "@luma.gl/core";
import type { RouteLine, TripPath } from "../lib/trips";
import {
  BASE_ALPHA, BUILD_ALPHA, DIM_ALPHA, ROUTE_RGB, SELECTED_ALPHA, SELECTED_RGB, SINGLE_TRAIL_LENGTH_MS, TRAIL_LENGTH_MS,
} from "./constants";

/** The view sets the mode (docs/DESIGN.md §3.4). */
export type MapMode = "still" | "moving" | "single";

/** The set of layers on screen: the mode, after reduced motion and a missing route. */
export type LayerSet = MapMode;

export interface RouteEnd {
  position: [number, number];
  color: [number, number, number];
}

export interface LayerInput {
  mode: MapMode;
  /** False under reduced motion: moving and single draw still. */
  animate: boolean;
  lines: RouteLine[];
  trips: TripPath[];
  /** One run: its own line, its comet and its two end dots, over every route dimmed. */
  selectedLine: RouteLine | null;
  singleTrips: TripPath[];
  ends: RouteEnd[];
  time: number;
  /**
   * Sets shown before, kept but hidden. deck.gl frees a layer's buffers when it
   * leaves the list and rebuilds them from every route point when it returns,
   * which froze each switch between the Map tab, One run and the rest.
   */
  kept: ReadonlySet<LayerSet>;
  /** Interleaved only: draw under this map layer (the first label layer). */
  beforeId: string | undefined;
}

// Normal blending: a trail paints over the map like ink, so a route run once is
// a see-through line and a route run often turns solid (docs/DESIGN.md §3.3).
// Depth test on, depth write off: trails never hide each other.
const PAINT_OVER: Parameters = {
  blend: true,
  blendColorOperation: "add",
  blendColorSrcFactor: "src-alpha",
  blendColorDstFactor: "one-minus-src-alpha",
  blendAlphaOperation: "add",
  blendAlphaSrcFactor: "one",
  blendAlphaDstFactor: "one-minus-src-alpha",
  depthCompare: "less-equal",
  depthWriteEnabled: false,
};

// The heatmap's base: overlapping routes take the max, not the sum, so every
// street run at least once gets the same strength. "max" ignores the blend
// factors, so the colour is premultiplied by hand (the canvas is premultiplied).
// Overlaid only: in `?render=interleaved` the max would be taken against the map.
const NO_STACK: Parameters = {
  blend: true,
  blendColorOperation: "max",
  blendAlphaOperation: "max",
  depthCompare: "less-equal",
  depthWriteEnabled: false,
};

const WIDTH = {
  getWidth: 4,
  widthUnits: "meters" as const,
  widthMinPixels: 1.5,
  widthMaxPixels: 3.5,
  capRounded: true,
  jointRounded: true,
};

/** One run's comet draws a little wider than the trails, so it reads as the runner. */
const COMET_WIDTH = { ...WIDTH, getWidth: 6, widthMinPixels: 2.5, widthMaxPixels: 5 };

/** The layer set to show for this input. */
export function shownSet(i: Pick<LayerInput, "mode" | "animate" | "selectedLine">): LayerSet {
  if (i.mode === "moving" && i.animate) return "moving";
  if (i.mode === "single" && i.selectedLine) return "single";
  return "still";
}

export function buildLayers(i: LayerInput): Layer[] {
  // Spread, so TypeScript doesn't reject the overlay-only `beforeId` prop.
  const order: { beforeId?: string } = i.beforeId ? { beforeId: i.beforeId } : {};
  const shown = shownSet(i);
  const has = (set: LayerSet): boolean => set === shown || i.kept.has(set);
  const common = (set: LayerSet) => ({ visible: set === shown, ...order });

  const still = (
    set: LayerSet, id: string, data: RouteLine[], alpha: number,
    rgb: [number, number, number] = ROUTE_RGB,
  ): Layer =>
    new PathLayer<RouteLine>({
      id,
      data,
      getPath: (d) => d.path,
      getColor: [...rgb, alpha],
      ...WIDTH,
      parameters: PAINT_OVER,
      ...common(set),
    });

  // A flat layer: overlaps take the max, so every street gets the same strength.
  const flat = (set: LayerSet, id: string, data: RouteLine[], alpha: number): Layer => {
    const [r, g, b] = ROUTE_RGB.map((c) => Math.round((c * alpha) / 255));
    return new PathLayer<RouteLine>({
      id,
      data,
      getPath: (d) => d.path,
      getColor: [r, g, b, alpha],
      ...WIDTH,
      parameters: NO_STACK,
      ...common(set),
    });
  };

  const layers: Layer[] = [];

  if (has("still")) {
    layers.push(
      flat("still", "routes-base", i.lines, BASE_ALPHA),
      still("still", "routes-build", i.lines, BUILD_ALPHA),
    );
  }

  if (has("moving")) {
    layers.push(
      new TripsLayer<TripPath>({
        id: "routes-moving",
        data: i.trips,
        getPath: (d) => d.path,
        getTimestamps: (d) => d.timestamps,
        getColor: ROUTE_RGB,
        currentTime: i.time,
        trailLength: TRAIL_LENGTH_MS,
        fadeTrail: true,
        ...WIDTH,
        parameters: PAINT_OVER,
        ...common("moving"),
      }),
    );
  }

  if (has("single")) {
    // Every route, the selected one too, so opening another run reuses it. The
    // amber line draws over its own dimmed copy.
    layers.push(flat("single", "routes-dim", i.lines, DIM_ALPHA));
  }

  // One run's own layers are small, so they come and go with the run.
  if (shown === "single" && i.selectedLine) {
    layers.push(
      still("single", "route-selected", [i.selectedLine], i.animate ? SELECTED_ALPHA : 255, SELECTED_RGB),
    );
    if (i.animate) {
      layers.push(
        new TripsLayer<TripPath>({
          id: "route-comet",
          data: i.singleTrips,
          getPath: (d) => d.path,
          getTimestamps: (d) => d.timestamps,
          getColor: SELECTED_RGB,
          currentTime: i.time,
          trailLength: SINGLE_TRAIL_LENGTH_MS,
          fadeTrail: true,
          ...COMET_WIDTH,
          parameters: PAINT_OVER,
          ...order,
        }),
      );
    }
    layers.push(
      new ScatterplotLayer<RouteEnd>({
        id: "route-ends",
        data: i.ends,
        getPosition: (d) => d.position,
        getFillColor: (d) => d.color,
        getRadius: 6,
        radiusUnits: "pixels",
        stroked: true,
        getLineColor: [7, 9, 12],
        lineWidthMinPixels: 2,
        ...order,
      }),
    );
  }

  return layers;
}
