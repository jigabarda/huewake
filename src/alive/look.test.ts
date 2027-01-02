import assert from "node:assert/strict";
import { test } from "node:test";
import { contrast } from "../design/contrast.ts";
import { onPrint, palettes } from "../design/tokens.ts";
import { colorAt, depthAt, grayOf, movesAt, offsetOf, TEXT_START } from "./look.ts";

test("color rises with every step, from none to all of it", () => {
  assert.deepEqual([0, 0.25, 0.5, 0.75, 1].map(colorAt), [0, 0.15, 0.4, 0.7, 1]);
  for (const steps of [1, 3, 7, 50]) {
    const colors = Array.from({ length: steps + 1 }, (_, done) => colorAt(done / steps));
    assert.ok(colors.every((color, i) => i === 0 || color > colors[i - 1]!), `${steps} steps`);
  }
});

test("prints lift and move from halfway, and stand highest when done", () => {
  assert.deepEqual([0, 0.49].map(depthAt), [0, 0]);
  assert.ok(depthAt(0.5) > 0 && depthAt(0.99) < depthAt(1));
  assert.deepEqual([0.49, 0.5, 1].map(movesAt), [false, true, true]);
});

test("a color card starts gray", () => assert.match(grayOf("#1F7F86"), /^#([0-9A-F]{2})\1\1$/));

test("items do not move in step with each other", () => {
  const offsets = ["a1", "a2", "b1"].map(offsetOf);
  assert.ok(offsets.every((o) => o >= 0 && o < 1));
  assert.equal(new Set(offsets).size, 3);
});

test("the words of a goal that has not started are still readable", () => {
  const mix = (at: number) => Math.round(parseInt(onPrint.slice(at, at + 2), 16) * TEXT_START + parseInt(palettes.light.print.slice(at, at + 2), 16) * (1 - TEXT_START)).toString(16).padStart(2, "0");
  assert.ok(contrast(`#${mix(1)}${mix(3)}${mix(5)}`, palettes.light.print) >= 4.5);
});
