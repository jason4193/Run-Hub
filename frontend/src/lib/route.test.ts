import { test } from "node:test";
import assert from "node:assert/strict";
import { HOME, parseHash, parseRender, viewHash } from "./route.ts";

test("each tab hash opens its tab", () => {
  assert.deepEqual(parseHash("#home"), { kind: "tab", tab: "home" });
  assert.deepEqual(parseHash("#plan"), { kind: "tab", tab: "plan" });
  assert.deepEqual(parseHash("#runs"), { kind: "tab", tab: "runs" });
  assert.deepEqual(parseHash("#map"), { kind: "tab", tab: "map" });
});

test("a run hash opens One run with its id", () => {
  assert.deepEqual(parseHash("#run-i215865798"), { kind: "run", id: "i215865798" });
});

test("an empty or unknown hash falls back to home", () => {
  for (const h of ["", "#", "#nope", "#run-", "#PLAN", "#home/extra"]) {
    assert.deepEqual(parseHash(h), HOME, h);
  }
});

test("a hash without the leading # still parses", () => {
  assert.deepEqual(parseHash("plan"), { kind: "tab", tab: "plan" });
});

test("viewHash round-trips every view", () => {
  for (const h of ["#home", "#plan", "#runs", "#map", "#run-i215865798"]) {
    assert.equal(viewHash(parseHash(h)), h);
  }
});

test("the render switch is overlaid unless the link asks for interleaved", () => {
  assert.equal(parseRender(""), "overlaid");
  assert.equal(parseRender("?render=interleaved"), "interleaved");
  assert.equal(parseRender("?render=foo"), "overlaid");
  assert.equal(parseRender("?x=1&render=interleaved"), "interleaved");
});
