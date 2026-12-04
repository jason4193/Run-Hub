import { test } from "node:test";
import assert from "node:assert/strict";
import { countPlaces } from "./places.ts";
import { thumbPath } from "./thumb.ts";

test("runs that start within 50 km share one Place", () => {
  const cbd: [number, number] = [-33.87, 151.21];
  const parramatta: [number, number] = [-33.815, 151.003]; // about 20 km from the CBD
  const hobart: [number, number] = [-42.88, 147.33];
  const cairns: [number, number] = [-16.9, 145.76];
  assert.equal(countPlaces([cbd, parramatta, cbd, hobart, cairns, hobart]), 3);
  assert.equal(countPlaces([]), 0);
});

test("the thumbnail fits the route in the square, north up", () => {
  assert.equal(thumbPath([[0, 0], [0, 1]], 64, 6), "M6,32L58,32"); // west to east
  assert.equal(thumbPath([[0, 0], [1, 0]], 64, 6), "M32,58L32,6"); // south to north
  assert.equal(thumbPath([[0, 0]], 64, 6), "");
  assert.equal(thumbPath([[0, 0], [0, 0]], 64, 6), "");
});
