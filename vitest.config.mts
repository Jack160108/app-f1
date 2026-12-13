import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  resolve: {
    tsconfigPaths: true,
  },
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./tests/setup.ts"],
    include: ["tests/**/*.test.{ts,tsx}"],
    css: false,
    coverage: {
      provider: "v8",
      include: ["src/domain/**/*.ts", "src/providers/**/*.ts"],
      exclude: [
        "src/providers/e2e-fixture.ts",
        "src/providers/f1live/client.ts",
        "src/providers/f1live/provider.ts",
      ],
      reporter: ["text", "html"],
      thresholds: {
        "src/domain/**": {
          statements: 95,
          branches: 90,
          functions: 95,
          lines: 95,
        },
        "src/providers/jolpica/**": {
          statements: 85,
          branches: 80,
          functions: 85,
          lines: 85,
        },
        "src/providers/openf1/**": {
          statements: 80,
          branches: 65,
          functions: 70,
          lines: 80,
        },
        "src/providers/f1live/**": {
          statements: 85,
          branches: 65,
          functions: 90,
          lines: 85,
        },
        "src/providers/*.ts": {
          statements: 80,
          branches: 70,
          functions: 60,
          lines: 80,
        },
      },
    },
  },
});
