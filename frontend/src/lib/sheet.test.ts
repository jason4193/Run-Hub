import { test } from "node:test";
import assert from "node:assert/strict";
import { settleStop, stopPositions } from "./sheet.ts";

const P = { full: 12, middle: 248, low: 684 };

test("stops on a 390 x 800 phone with no safe area", () => {
  // 800 - 84 tab bar - 72 header - 384 content
  assert.deepEqual(stopPositions(800, 0, 0), { full: 12, middle: 260, low: 684 });
});

test("stops respect the safe areas", () => {
  assert.deepEqual(stopPositions(800, 47, 34), { full: 59, middle: 226, low: 650 });
});

test("middle shows the Home card row, but keeps a strip of map on a short phone", () => {
  assert.equal(stopPositions(667, 0, 0).middle, 133); // 20% of 667, not 127
  assert.equal(stopPositions(560, 0, 0).middle, 112);
});

test("middle never sits below 45% on a tall screen", () => {
  assert.equal(stopPositions(1200, 0, 0).middle, 540);
});

test("stops stay in order full <= middle <= low at every height", () => {
  for (let h = 200; h <= 1400; h += 25) {
    const p = stopPositions(h, 47, 34);
    assert.ok(p.full <= p.middle && p.middle <= p.low, `height ${h}: ${JSON.stringify(p)}`);
  }
});

test("a slow release settles at the nearest stop", () => {
  assert.equal(settleStop(P, 250, 0), "middle");
  assert.equal(settleStop(P, 400, 0.2), "middle");
  assert.equal(settleStop(P, 480, -0.2), "low");
  assert.equal(settleStop(P, 100, 0), "full");
});

test("just under the flick speed is still a slow release", () => {
  assert.equal(settleStop(P, 300, -0.49), "middle");
});

test("a flick up goes to the next stop above", () => {
  assert.equal(settleStop(P, 240, -1), "full");
  assert.equal(settleStop(P, 300, -0.8), "middle");
  assert.equal(settleStop(P, 570, -0.5), "middle");
});

test("a flick down goes to the next stop below", () => {
  assert.equal(settleStop(P, 260, 0.8), "low");
  assert.equal(settleStop(P, 100, 1), "middle");
});

test("a flick past the end stays at the end stop", () => {
  assert.equal(settleStop(P, 12, -2), "full");
  assert.equal(settleStop(P, 684, 2), "low");
});
