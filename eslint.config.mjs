import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "coverage/**",
    ".cache/**",
    "next-env.d.ts",
    ".next-e2e/**",
    "src/providers/openf1/client.ts",
    "src/providers/openf1/**",
    "**/src/providers/openf1/client.ts",
    "**/src/providers/openf1/**",
  ]),
  ...nextVitals,
  ...nextTs,
  {
    files: ["src/providers/openf1/**/*.ts"],
    rules: {
      "@typescript-eslint/no-explicit-any": "off",
      "@typescript-eslint/no-empty-object-type": "off",
      "@typescript-eslint/ban-ts-comment": "off",
    },
  },
]);

export default eslintConfig;
