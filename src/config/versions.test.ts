import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const read = (path: string) => JSON.parse(readFileSync(new URL(`../../${path}`, import.meta.url), "utf8")) as Record<string, unknown>;
const numbers = (version: string) => version.replace(/^[~^]/, "").split(".").map(Number) as [number, number, number];

/** True when `version` is what `wanted` allows. Expo writes exact versions, or "~" for newer patches. */
function fits(version: string, wanted: string): boolean {
  const [major, minor, patch] = numbers(version);
  const [a, b, c] = numbers(wanted);
  if (wanted.startsWith("~")) return major === a && minor === b && patch >= c;
  if (wanted.startsWith("^")) return major === a && (minor > b || (minor === b && patch >= c));
  return version === wanted;
}

test("native packages are the versions this Expo release is tested with", () => {
  const app = read("package.json") as { dependencies: Record<string, string>; devDependencies: Record<string, string> };
  const tested = read("node_modules/expo/bundledNativeModules.json") as Record<string, string>;
  const names = Object.keys({ ...app.dependencies, ...app.devDependencies }).filter((name) => tested[name]);
  assert.ok(names.includes("react") && names.includes("react-native"));
  const wrong = names.flatMap((name) => {
    const installed = (read(`node_modules/${name}/package.json`) as { version: string }).version;
    return fits(installed, tested[name]!) ? [] : [`${name} is ${installed}, but Expo is tested with ${tested[name]}`];
  });
  assert.deepEqual(wrong, [], "Run `npx expo install --fix`");
});
