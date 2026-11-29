import { test } from "node:test";
import assert from "node:assert/strict";
import { routeBounds } from "./bounds.ts";
import type { SnapshotActivity } from "../types/snapshot.ts";

const run = (latlngs: [number, number][]): SnapshotActivity => ({
  id: "i1", name: "Run", type: "Run", startDateLocal: "2026-11-29T07:39:00",
  distance: 1000, movingTime: 300, pace: null, routeId: null, latlngs,
});

test("a run's bounds are [[minLng, minLat], [maxLng, maxLat]]", () => {
  assert.deepEqual(
    routeBounds(run([[-33.87, 151.2], [-33.86, 151.21], [-33.88, 151.205]])),
    [[151.2, -33.88], [151.21, -33.86]],
  );
});

test("a run with no points has no bounds", () => {
  assert.equal(routeBounds(run([])), null);
});
