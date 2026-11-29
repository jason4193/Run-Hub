import type { Map as MaplibreMap } from "maplibre-gl";

// Recolours CARTO dark-matter toward a calm night map: light slate land, muted
// green parks, muted blue water, and roads quieter than the trails, so the trail
// is the strongest thing on the map (docs/DESIGN.md §3.2). CARTO's labels and
// rails were made for a black map, so they are recoloured too. Matched by layer
// id, so a style update that renames a layer just leaves it as CARTO drew it.

const LAND = "#4E535E";
const PARK = "#4A6855";
const WATER = "#5068A0";
const ROAD_MAJOR = "#8A90A3";
const ROAD_SEC = "#737A8D";
const ROAD_MINOR = "#61677A";
const ROAD_CASE = "#454A56";
const RAIL = "#6B7080";
const BOUNDARY = "#646A78";
export const BUILDING = "#5A606C";

const HALO = "#3B404A";
const PLACE_TEXT = "#D3D7DF";
const ROAD_TEXT = "#AEB3C0";
const WATER_TEXT = "#B7C3DE";

/** [layer id pattern, paint properties]. The first match wins. */
const RULES: [RegExp, Record<string, string>][] = [
  [/^background$/, { "background-color": LAND }],
  [/^landuse_residential$/, { "fill-color": "rgba(0, 0, 0, 0)" }],
  [/^(landcover|park_|landuse$)/, { "fill-color": PARK }],
  [/^water$/, { "fill-color": WATER }],
  [/^waterway$/, { "line-color": WATER }],
  [/rail|^aeroway/, { "line-color": RAIL }],
  [/^boundary_/, { "line-color": BOUNDARY }],
  [/_(mot|trunk|pri)_fill/, { "line-color": ROAD_MAJOR }],
  [/_sec_fill/, { "line-color": ROAD_SEC }],
  [/_(minor|service)_fill|_path$|_path_areas$/, { "line-color": ROAD_MINOR }],
  [/_case/, { "line-color": ROAD_CASE }],
  [/^building-top$/, { "fill-color": BUILDING }],
  [/^(place_|poi_)/, { "text-color": PLACE_TEXT, "text-halo-color": HALO }],
  [/^roadname_/, { "text-color": ROAD_TEXT, "text-halo-color": HALO }],
  [/^water(name|way_label)/, { "text-color": WATER_TEXT, "text-halo-color": HALO }],
];

export function tintBasemap(map: MaplibreMap): void {
  for (const layer of map.getStyle().layers ?? []) {
    const rule = RULES.find(([pattern]) => pattern.test(layer.id));
    if (!rule) continue;
    for (const [property, value] of Object.entries(rule[1])) {
      map.setPaintProperty(layer.id, property, value);
    }
  }
}
