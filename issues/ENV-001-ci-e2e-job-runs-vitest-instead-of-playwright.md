# CI E2E Stage Runs Vitest with No-Op Instead of Playwright Suite

**Severity:** High
**Area:** Env
**Evidence:**
- [.github/workflows/ci.yml#L77-L80](file:///c:/Users/Mohammad/.antigravity-profiles/Farhad/home/Desktop/pendings/resana-pack/vitrin/.github/workflows/ci.yml#L77-L80):
  ```yaml
  - name: Run E2E Tests
    run: |
      pnpm exec vitest run --passWithNoTests
  ```
- [vitest.config.mjs#L6](file:///c:/Users/Mohammad/.antigravity-profiles/Farhad/home/Desktop/pendings/resana-pack/vitrin/vitest.config.mjs#L6): `exclude: ["tests/e2e/**", "node_modules/**"]`
- [tests/e2e/test_journey.spec.ts](file:///c:/Users/Mohammad/.antigravity-profiles/Farhad/home/Desktop/pendings/resana-pack/vitrin/tests/e2e/test_journey.spec.ts) and [tests/e2e/test_a11y.spec.ts](file:///c:/Users/Mohammad/.antigravity-profiles/Farhad/home/Desktop/pendings/resana-pack/vitrin/tests/e2e/test_a11y.spec.ts): Exist on disk but never execute in CI

**Description:**
The GitHub Actions workflow `ci.yml` defines an `e2e` job that executes `pnpm exec vitest run --passWithNoTests`. However, `vitest.config.mjs` explicitly excludes all files inside `tests/e2e/**`. As a result, Vitest finds zero tests, exits cleanly due to `--passWithNoTests`, and the actual Playwright end-to-end journey and accessibility tests never run in CI.

**Impact:**
End-to-end user workflows, accessibility audits (`@axe-core/playwright`), and full-stack regressions between Next.js frontends and the FastAPI backend are completely unverified in CI, allowing breaking UI/API changes to merge undetected.

**Remediation:**
Update the `e2e` job in `.github/workflows/ci.yml` to spin up the local services via `docker compose -f compose.yaml up -d --wait` and run `pnpm test:e2e` (`playwright test`) with proper browser installation steps.

**Related:**
- [docs/rules/engineering-handbook.md §9.1, §9.6](file:///c:/Users/Mohammad/.antigravity-profiles/Farhad/home/Desktop/pendings/resana-pack/vitrin/docs/rules/engineering-handbook.md)
