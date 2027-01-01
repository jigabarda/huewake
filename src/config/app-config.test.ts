import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const { expo } = JSON.parse(readFileSync(new URL("../../app.json", import.meta.url), "utf8"));

test("the Android app cannot use the internet", () => {
  assert.ok(expo.android.blockedPermissions.includes("android.permission.INTERNET"));
});

test("Android does not copy boards to a cloud backup", () => {
  assert.equal(expo.android.allowBackup, false);
});

test("the app is for phones only", () => {
  assert.deepEqual([...expo.platforms].sort(), ["android", "ios"]);
  assert.equal(expo.ios.supportsTablet, false);
});
