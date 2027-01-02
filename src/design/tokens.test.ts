import assert from "node:assert/strict";
import { test } from "node:test";
import { contrast } from "./contrast.ts";
import { cardColors, markOnPrint, onPrint, onPrintMuted, palettes } from "./tokens.ts";

for (const [name, c] of Object.entries(palettes)) {
  test(`${name}: text and controls are readable on every ground`, () => {
    for (const ground of [c.background, c.table, c.surface]) {
      for (const text of [c.text, c.textMuted, c.notice, c.mark]) assert.ok(contrast(text, ground) >= 4.5, `${text} on ${ground}`);
      for (const edge of [c.control, c.focus]) assert.ok(contrast(edge, ground) >= 3, `${edge} on ${ground}`);
    }
    assert.ok(contrast(c.onAction, c.action) >= 4.5);
    assert.ok(contrast(c.onMark, c.mark) >= 4.5);
    for (const text of [onPrint, onPrintMuted, markOnPrint]) assert.ok(contrast(text, c.print) >= 4.5);
  });
}

test("card colors are written the way the database accepts them", () => {
  for (const { value } of cardColors) assert.match(value, /^#[0-9A-F]{6}$/);
  assert.equal(new Set(cardColors.map((c) => c.name)).size, cardColors.length);
});
