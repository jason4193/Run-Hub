import { useEffect, useMemo, useRef, useState } from "react";
import { Map, useControl } from "react-map-gl/maplibre";
import type { MapEvent, MapRef } from "react-map-gl/maplibre";
import maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { MapboxOverlay } from "@deck.gl/mapbox";
import type { MapboxOverlayProps } from "@deck.gl/mapbox";
import type { SnapshotActivity } from "../types/snapshot";
import type { RenderMode } from "../lib/route";
import { buildSingleTrips, buildTrips, routeLines } from "../lib/trips";
import { initialViewState, routeBounds } from "../lib/bounds";
import { useLoopClock } from "../anim/useLoopClock";
import { addBuildingsLayer, firstSymbolLayerId } from "./buildingsLayer";
import { tintBasemap } from "./basemapStyle";
import { buildLayers, shownSet, type LayerSet, type MapMode, type RouteEnd } from "./layers";
import {
  CARTO_DARK, END_RGB, FIT_PADDING_PX, FLY_MS, LOOP_MS, PAD_EASE_MS, SINGLE_LOOP_MS, START_RGB,
} from "./constants";

export interface MapPadding {
  top: number;
  bottom: number;
  left: number;
  right: number;
}

export interface MapViewProps {
  activities: SnapshotActivity[];
  mode: MapMode;
  /** One run's id when `mode` is "single"; null otherwise. */
  selectedId: string | null;
  /** Pan and zoom on or off (docs/DESIGN.md §2.1, §2.2). */
  interactive: boolean;
  /** The part of the map the Panel covers, so routes frame in the visible part. */
  padding: MapPadding;
  render: RenderMode;
  reducedMotion: boolean;
}

/** deck.gl over the MapLibre map on its own canvas, or interleaved for `?render=interleaved`. */
function DeckOverlay(props: MapboxOverlayProps) {
  const overlay = useControl<MapboxOverlay>(() => new MapboxOverlay(props));
  overlay.setProps(props);
  return null;
}

/**
 * The one map (ADR 0006). Loaded as its own chunk after the Panel. The map owns
 * the camera; the animation clock lives here so nothing else redraws per frame.
 */
export default function MapView({
  activities, mode, selectedId, interactive, padding, render, reducedMotion,
}: MapViewProps) {
  const mapRef = useRef<MapRef>(null);
  const [loaded, setLoaded] = useState(false);
  const [beforeId, setBeforeId] = useState<string | undefined>(undefined);
  /** The tilt and rotation before One run went top-down, restored on leaving it. */
  const restPose = useRef<{ pitch: number; bearing: number } | null>(null);
  /** Layer sets already built, kept hidden so a view switch doesn't rebuild them. */
  const kept = useRef(new Set<LayerSet>());

  const lines = useMemo(() => routeLines(activities), [activities]);
  const trips = useMemo(() => buildTrips(activities, LOOP_MS), [activities]);
  const selected = useMemo(
    () => activities.find((a) => a.id === selectedId) ?? null,
    [activities, selectedId],
  );
  const selectedLine = useMemo(
    () => lines.find((l) => l.id === selectedId) ?? null,
    [lines, selectedId],
  );
  const singleTrips = useMemo(
    () => (selected ? buildSingleTrips(selected, SINGLE_LOOP_MS) : []),
    [selected],
  );
  const ends = useMemo<RouteEnd[]>(() => {
    if (!selectedLine) return [];
    const p = selectedLine.path;
    return [
      { position: p[0], color: START_RGB },
      { position: p[p.length - 1], color: END_RGB },
    ];
  }, [selectedLine]);

  const animate =
    !reducedMotion && (mode === "moving" || (mode === "single" && selectedLine !== null));
  const time = useLoopClock(animate, mode === "single" ? SINGLE_LOOP_MS : LOOP_MS);

  const layers = buildLayers({
    mode, animate, lines, trips, selectedLine, singleTrips, ends, time, kept: kept.current,
    beforeId: render === "interleaved" ? beforeId : undefined,
  });
  kept.current.add(shownSet({ mode, animate, selectedLine }));

  // Pan and zoom on or off.
  useEffect(() => {
    const map = mapRef.current?.getMap();
    if (!map || !loaded) return;
    const handlers: { enable(): void; disable(): void }[] = [
      map.dragPan, map.scrollZoom, map.boxZoom, map.dragRotate,
      map.keyboard, map.doubleClickZoom, map.touchZoomRotate, map.touchPitch,
    ];
    for (const h of handlers) {
      if (interactive) h.enable();
      else h.disable();
    }
  }, [interactive, loaded]);

  // Camera: One run flies to its route top-down; leaving it tilts back to where
  // the map was. Otherwise only the padding changes.
  const { top, bottom, left, right } = padding;
  useEffect(() => {
    const map = mapRef.current?.getMap();
    if (!map || !loaded) return;
    const base = { top, bottom, left, right };
    if (mode === "single" && selected) {
      const b = routeBounds(selected);
      if (b) {
        restPose.current ??= { pitch: map.getPitch(), bearing: map.getBearing() };
        map.setPadding(base);
        // fitBounds sizes the box as seen from straight above, so it fits only
        // at pitch 0. Its padding adds to the map's own padding.
        map.fitBounds(b, {
          padding: FIT_PADDING_PX,
          duration: reducedMotion ? 0 : FLY_MS,
          pitch: 0,
          bearing: 0,
        });
        return;
      }
    }
    const rest = restPose.current;
    restPose.current = null;
    map.easeTo({ padding: base, ...rest, duration: reducedMotion ? 0 : PAD_EASE_MS });
  }, [mode, selected, top, bottom, left, right, loaded, reducedMotion]);

  return (
    <div className="map-view" data-loaded={loaded}>
      <Map
        ref={mapRef}
        mapLib={maplibregl}
        mapStyle={CARTO_DARK}
        initialViewState={{ ...initialViewState(), padding }}
        attributionControl={false}
        style={{ width: "100%", height: "100%" }}
        onLoad={(e: MapEvent) => {
          tintBasemap(e.target);
          const labels = firstSymbolLayerId(e.target);
          addBuildingsLayer(e.target, labels);
          setBeforeId(labels);
          setLoaded(true);
        }}
      >
        <DeckOverlay interleaved={render === "interleaved"} layers={layers} />
      </Map>
    </div>
  );
}
