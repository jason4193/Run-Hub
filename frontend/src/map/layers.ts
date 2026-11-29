import type { Layer } from "@deck.gl/core";
import { PathLayer, ScatterplotLayer } from "@deck.gl/layers";
import { TripsLayer } from "@deck.gl/geo-layers";
import type { Parameters } from "@luma.gl/core";
import type { RouteLine, TripPath } from "../lib/trips";
import {
  DIM_ALPHA, ROUTE_RGB, SINGLE_TRAIL_LENGTH_MS, STILL_ALPHA, TRAIL_LENGTH_MS,
} from "./constants";

/** The view sets the mode (docs/DESIGN.md §3.4). */
export type MapMode = "still" | "moving" | "single";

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
  /** One run: every other route, its own line, its comet and its two end dots. */
  dimLines: RouteLine[];
  selectedLine: RouteLine | null;
  singleTrips: TripPath[];
  ends: RouteEnd[];
  time: number;
  /** Interleaved only: draw under this map layer (the first label layer). */
  beforeId: string | undefined;
}

// Additive blending: overlapping routes stack toward a white-hot core, which is
// the heatmap (docs/DESIGN.md §3.3). Depth test on, depth write off: buildings
// hide trails behind them, and trails still add up on each other.
const ADDITIVE: Parameters = {
  blend: true,
  blendColorOperation: "add",
  blendColorSrcFactor: "src-alpha",
  blendColorDstFactor: "one",
  blendAlphaOperation: "add",
  blendAlphaSrcFactor: "src-alpha",
  blendAlphaDstFactor: "one",
  depthCompare: "less-equal",
  depthWriteEnabled: false,
};

const WIDTH = {
  getWidth: 6,
  widthUnits: "meters" as const,
  widthMinPixels: 2.5,
  widthMaxPixels: 6,
  capRounded: true,
  jointRounded: true,
};

export function buildLayers(i: LayerInput): Layer[] {
  // Spread, so TypeScript doesn't reject the overlay-only `beforeId` prop.
  const order: { beforeId?: string } = i.beforeId ? { beforeId: i.beforeId } : {};

  const still = (id: string, data: RouteLine[], alpha: number): Layer =>
    new PathLayer<RouteLine>({
      id,
      data,
      getPath: (d) => d.path,
      getColor: [...ROUTE_RGB, alpha],
      ...WIDTH,
      parameters: ADDITIVE,
      ...order,
    });

  if (i.mode === "moving" && i.animate) {
    return [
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
        parameters: ADDITIVE,
        ...order,
      }),
    ];
  }

  if (i.mode === "single" && i.selectedLine) {
    const layers: Layer[] = [
      still("routes-dim", i.dimLines, DIM_ALPHA),
      still("route-selected", [i.selectedLine], i.animate ? STILL_ALPHA : 255),
    ];
    if (i.animate) {
      layers.push(
        new TripsLayer<TripPath>({
          id: "route-comet",
          data: i.singleTrips,
          getPath: (d) => d.path,
          getTimestamps: (d) => d.timestamps,
          getColor: ROUTE_RGB,
          currentTime: i.time,
          trailLength: SINGLE_TRAIL_LENGTH_MS,
          fadeTrail: true,
          ...WIDTH,
          parameters: ADDITIVE,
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
    return layers;
  }

  return [still("routes-still", i.lines, STILL_ALPHA)];
}
