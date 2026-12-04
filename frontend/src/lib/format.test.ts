import { test } from "node:test";
import assert from "node:assert/strict";
import { formatPaceFromSpeed } from "./format.ts";

test("a run's pace comes from the API's speed in metres per second", () => {
  // The 29 Nov Long Run: 15,074 m in 6,186 s, which the API sends as pace 2.4368 m/s.
  assert.equal(formatPaceFromSpeed(2.4368267), "6:50");
  assert.equal(formatPaceFromSpeed(1000 / 312), "5:12");
  assert.equal(formatPaceFromSpeed(null), "-");
  assert.equal(formatPaceFromSpeed(0), "-");
});
