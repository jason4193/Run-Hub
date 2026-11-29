import type { LatLng } from "../types/snapshot";

/** An SVG path drawing a route in a `size` square with `pad` inside, north up, shape kept. "" when there is nothing to draw. */
export function thumbPath(latlngs: LatLng[], size: number, pad: number): string {
  if (latlngs.length < 2) return "";
  const cos = Math.cos((latlngs[0][0] * Math.PI) / 180);
  const xs = latlngs.map((p) => p[1] * cos);
  const ys = latlngs.map((p) => -p[0]);
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (let i = 0; i < xs.length; i++) {
    minX = Math.min(minX, xs[i]); maxX = Math.max(maxX, xs[i]);
    minY = Math.min(minY, ys[i]); maxY = Math.max(maxY, ys[i]);
  }
  const span = Math.max(maxX - minX, maxY - minY);
  if (span === 0) return "";
  const inner = size - 2 * pad;
  const k = inner / span;
  const ox = pad + (inner - (maxX - minX) * k) / 2;
  const oy = pad + (inner - (maxY - minY) * k) / 2;
  const r = (v: number): number => Math.round(v * 10) / 10;
  return xs.map((x, i) => `${i === 0 ? "M" : "L"}${r(ox + (x - minX) * k)},${r(oy + (ys[i] - minY) * k)}`).join("");
}
