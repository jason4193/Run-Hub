import type { Layer } from "@deck.gl/core";
import { PathLayer, ScatterplotLayer } from "@deck.gl/layers";
import { TripsLayer } from "@deck.gl/geo-layers";
import type { Parameters } from "@luma.gl/core";
import type { RouteLine, TripPath } from "../lib/trips";
import {
  BASE_ALPHA, BUILD_ALPHA, DIM_ALPHA, ROUTE_RGB, SELECTED_ALPHA, SINGLE_TRAIL_LENGTH_MS, TRAIL_LENGTH_MS,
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
      parameters: PAINT_OVER,
      ...order,
    });

  const [r, g, b] = ROUTE_RGB.map((c) => Math.round((c * BASE_ALPHA) / 255));
  const base = (): Layer =>
    new PathLayer<RouteLine>({
      id: "routes-base",
      data: i.lines,
      getPath: (d) => d.path,
      getColor: [r, g, b, BASE_ALPHA],
      ...WIDTH,
      parameters: NO_STACK,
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
        parameters: PAINT_OVER,
        ...order,
      }),
    ];
  }

  if (i.mode === "single" && i.selectedLine) {
    const layers: Layer[] = [
      still("routes-dim", i.dimLines, DIM_ALPHA),
      still("route-selected", [i.selectedLine], i.animate ? SELECTED_ALPHA : 255),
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
    return layers;
  }

  return [base(), still("routes-build", i.lines, BUILD_ALPHA)];
}
