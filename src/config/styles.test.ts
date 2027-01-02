import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";

// Reanimated only draws a style again for values that the style reads itself. A value read inside a helper is missed, and the movement stops.
const HELPER = /^( *)const (\w+) = \([^)]*\)[^=]*=> \{\n\s*"worklet";\n([\s\S]*?)^\1\};/gm;

function hiddenReads(code: string): string[] {
  const styles = [...code.matchAll(/use(?:AnimatedStyle|DerivedValue)\(([\s\S]*?)\);$/gm)].map((m) => m[1]!).join("\n");
  return [...code.matchAll(HELPER)].filter(([, , name, body]) => body!.includes(".get()") && styles.includes(`${name}(`)).map((m) => m[2]!);
}

test("moving styles read their values themselves", () => {
  assert.deepEqual(hiddenReads('  const wave = (n: number) => {\n    "worklet";\n    return time.get() * n;\n  };\n  const a = useAnimatedStyle(() => ({ opacity: wave(1) }));\n'), ["wave"]);
  for (const file of readdirSync("src", { recursive: true, encoding: "utf8" }).filter((f) => f.endsWith(".ts") || f.endsWith(".tsx"))) {
    if (file.endsWith(".test.ts")) continue;
    assert.deepEqual(hiddenReads(readFileSync(`src/${file}`, "utf8").replaceAll("\r\n", "\n")), [], file);
  }
});
