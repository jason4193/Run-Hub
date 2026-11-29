import { test } from "node:test";
import assert from "node:assert/strict";
import { simplifyRoute } from "./simplify.ts";
import type { LatLng } from "../types/snapshot.ts";

// Points given in metres north and east of a spot in Sydney.
const LAT0 = -33.87;
const M_PER_DEG = 111_195;
const at = (north: number, east: number): LatLng => [
  LAT0 + north / M_PER_DEG,
  151.2 + east / (M_PER_DEG * Math.cos((LAT0 * Math.PI) / 180)),
];

test("a straight line keeps only its first and last points", () => {
  const line = [at(0, 0), at(0, 3), at(0, 6), at(0, 9), at(0, 12)];
  assert.deepEqual(simplifyRoute(line, 1), [at(0, 0), at(0, 12)]);
});

test("a corner wider than the tolerance stays; a smaller wiggle goes", () => {
  const route = [at(0, 0), at(0.5, 5), at(0, 10), at(10, 10)];
  assert.deepEqual(simplifyRoute(route, 1), [at(0, 0), at(0, 10), at(10, 10)]);
});

test("a loop that ends where it starts keeps its far side", () => {
  const loop = [at(0, 0), at(0, 20), at(20, 20), at(20, 0), at(0, 0)];
  assert.deepEqual(simplifyRoute(loop, 1), loop);
});

test("simplifying twice changes nothing", () => {
  const wiggly = Array.from({ length: 200 }, (_, i) => at(Math.sin(i / 7) * 15, i * 2.6));
  const once = simplifyRoute(wiggly, 1);
  assert.ok(once.length < wiggly.length);
  assert.deepEqual(simplifyRoute(once, 1), once);
});

test("a route of one or two points is kept as it is", () => {
  assert.deepEqual(simplifyRoute([at(0, 0)], 1), [at(0, 0)]);
  assert.deepEqual(simplifyRoute([at(0, 0), at(0, 1)], 1), [at(0, 0), at(0, 1)]);
});
