import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Minified pdf.js and tesseract workers copied by scripts/copy-assets.mjs.
    "public/vendor/**",
    // The app build and the copy of it that `cap sync` puts in the iOS project.
    "ios/App/App/public/**",
    "ios/App/build/**",
  ]),
  {
    // App Router only: a <head> element in a root layout (SiteShell,
    // global-not-found) is the documented way to add inline scripts.
    rules: { "@next/next/no-head-element": "off" },
  },
]);

export default eslintConfig;
