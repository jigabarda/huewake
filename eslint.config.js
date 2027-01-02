const { defineConfig } = require("eslint/config");
const expo = require("eslint-config-expo/flat");

module.exports = defineConfig([
  expo,
  { ignores: ["dist/*", ".expo/*", "android/*", "ios/*"] },
  {
    files: ["src/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-syntax": ["error", {
        selector: "MemberExpression[property.name='toSorted']",
        message: "Android's JavaScript engine has no toSorted, so the app would crash. Use [...list].sort().",
      }],
    },
  },
]);
