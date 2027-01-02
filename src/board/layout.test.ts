import assert from "node:assert/strict";
import { test } from "node:test";
import { textItem } from "../data/test-store.ts";
import { BORDER, itemName, keepInView, nearestTurn, openSpot, pageSize, printAspect, settleTurn, startWidth, textAspect, topLayer } from "./layout.ts";

test("the page fits tall and short phones and keeps its shape", () => {
  assert.deepEqual(pageSize(342, 800), { width: 342, height: 684 });
  assert.deepEqual(pageSize(342, 500), { width: 250, height: 500 });
  assert.deepEqual(pageSize(342, -20), { width: 0, height: 0 });
});

test("a photo's print leaves the picture its own shape", () => {
  for (const photo of [{ width: 2048, height: 1365 }, { width: 900, height: 1600 }, { width: 500, height: 500 }]) {
    const inside = (printAspect(photo) - BORDER * 2) / (1 - BORDER * 2);
    assert.ok(Math.abs(inside - photo.height / photo.width) < 1e-9);
  }
});

test("very long photos still start at a usable size", () => {
  assert.equal(startWidth(0.1), 0.6);
  assert.equal(startWidth(30), 0.24);
});

test("text cards grow with their words", () => {
  const short = textAspect("Rest");
  const long = textAspect("Wake up early enough to have a slow breakfast with everyone");
  assert.ok(long > short);
  assert.ok(textAspect("one\ntwo\nthree\nfour") > textAspect("one two"));
  assert.ok(textAspect("x".repeat(280)) <= 3);
  assert.equal(textAspect("Rest"), 0.5);
});

test("new items go to open places instead of piling up", () => {
  const placed: { x: number; y: number }[] = [];
  for (let i = 0; i < 9; i++) placed.push(openSpot(placed));
  assert.deepEqual(placed[0], { x: 0.5, y: 0.45 });
  assert.equal(new Set(placed.map((p) => `${p.x},${p.y}`)).size, 9);
  assert.ok(openSpot(placed));
});

test("a new item goes in front, also on an empty board", () => {
  assert.equal(topLayer([]), 0);
  assert.equal(topLayer([textItem("b", "1", { layer: 4 }), textItem("b", "2", { layer: 2 })]), 5);
});

test("items have names a screen reader can say", () => {
  const { text: _text, ...base } = textItem("b", "p2", { createdAt: 9 }) as Extract<ReturnType<typeof textItem>, { kind: "text" }>;
  const second = { ...base, kind: "photo", photoId: "x" } as const;
  const first = { ...second, id: "p1", createdAt: 3 };
  const words = textItem("b", "t", { text: "Slow\nmornings" });
  const all = [second, words, first];
  assert.equal(itemName(second, all, String), "Photo 2");
  assert.equal(itemName(words, all, String), "Text: Slow mornings");
  const { photoId: _photo, ...rest } = second;
  assert.equal(itemName({ ...rest, kind: "color", color: "#1F7F86" }, all, () => "Teal"), "Teal card");
});

test("an almost straight item settles straight, and a tilted one stays", () => {
  assert.equal(settleTurn(0.03), 0);
  assert.equal(settleTurn(Math.PI * 2 - 0.03), Math.PI * 2);
  assert.equal(settleTurn(0.3), 0.3);
});

test("turning back takes the short way round", () => {
  assert.ok(Math.abs(nearestTurn(Math.PI * 2 + 0.1, 0) - Math.PI * 2) < 1e-9);
  assert.ok(Math.abs(nearestTurn(3.1, -3.1) - (Math.PI * 2 - 3.1)) < 1e-9);
});

test("an enlarged page cannot be moved out of sight", () => {
  assert.equal(keepInView(50, 1, 300, 340), 0);
  assert.equal(keepInView(500, 2, 300, 340), 130);
  assert.equal(keepInView(-500, 2, 300, 340), -130);
  assert.equal(keepInView(40, 1.1, 300, 340), 0);
});
