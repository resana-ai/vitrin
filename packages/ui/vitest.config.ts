import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./vitest.setup.ts"],
    include: ["src/**/*.test.{ts,tsx}"],
    // the contrast test reads styles.css as text; every other CSS import stays empty in tests
    css: { include: [/\.css\?raw$/] },
    coverage: {
      provider: "v8",
      include: ["src/**/*.{ts,tsx}"],
      exclude: ["src/**/*.stories.tsx", "src/brand/generated/**", "src/**/*.test.{ts,tsx}"],
      thresholds: { lines: 80, functions: 80, statements: 80, branches: 70 },
    },
  },
});
