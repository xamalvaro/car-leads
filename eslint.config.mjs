import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    // Screens and pages ask the modules, which check who is asking.
    files: ["src/**/*.tsx", "src/app/**"],
    rules: {
      "no-restricted-imports": [
        "error",
        { patterns: ["firebase-admin*", "@/database/collections", "@/database/database"] },
      ],
    },
  },
  globalIgnores([
    ".next/**",
    "next-env.d.ts",
    "playwright-report/**",
    "test-results/**",
  ]),
]);
