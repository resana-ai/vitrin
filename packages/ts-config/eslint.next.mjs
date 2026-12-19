// Shared ESLint flat config for the Next.js apps (eslint-config-next: core web vitals + TypeScript).
import next from "eslint-config-next/core-web-vitals";
import ts from "eslint-config-next/typescript";

/** @param {{ ignores?: string[] }} [options] */
export function nextConfig(options = {}) {
  return [
    {
      ignores: [
        ".next/**",
        "coverage/**",
        "playwright-report/**",
        "test-results/**",
        "src/lib/api/schema.d.ts",
        ...(options.ignores ?? []),
      ],
    },
    ...next,
    ...ts,
    {
      rules: {
        "@typescript-eslint/no-unused-vars": ["error", { argsIgnorePattern: "^_", varsIgnorePattern: "^_" }],
        "react/no-danger": "off",
        // Sign-in, sign-out and downloads are route handlers under /api: they need a full page load, not <Link>.
        "@next/next/no-html-link-for-pages": "off",
      },
    },
  ];
}
