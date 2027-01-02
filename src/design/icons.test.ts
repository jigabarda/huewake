import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { test } from "node:test";
import { icons } from "./icons.ts";

test("every icon is where the font has it", () => {
  const font = createRequire(import.meta.url)("lucide-static/font/codepoints.json") as Record<string, number>;
  for (const [name, place] of Object.entries(icons)) assert.equal(place, font[name], name);
});
