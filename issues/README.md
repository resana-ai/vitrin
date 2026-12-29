# Vitrin — Issue Registry

Cross-cutting AI anti-patterns: see
[docs/rules/shared-ai-architecture.md §8](../docs/rules/shared-ai-architecture.md#8-anti-patterns-to-watch-for-in-each-service)
(SAI-01..07). This folder contains only service-specific findings.

| ID | Severity | Area | Summary | Status |
|---|---|---|---|---|
| [AI-001](AI-001-direct-gemini-sdk-and-key.md) | Critical | AI | Service holds direct Gemini API key and directly calls external provider endpoints | **Closed** (Batch 1) |
| [AI-002](AI-002-hardcoded-vendor-models.md) | High | AI | Hardcoded Google Gemini model names across backend, tests, and frontend UI | **Closed** (Batch 1) |
| [AI-003](AI-003-missing-litellm-client-and-env-vars.md) | High | AI | Missing LiteLLM OpenAI-compatible client and standard environment variables | **Closed** (Batch 1) |
| [AI-004](AI-004-missing-simple-mode-fallback-toggle.md) | Medium | AI | Lacks standard AI_SIMPLE_FALLBACK controlled graceful degradation | **Closed** (Batch 1) |
| [AI-005](AI-005-missing-prompts-directory-and-eval-harness.md) | High | AI | Missing prompts/ directory, versioned prompt files, and standalone eval.py harness | **Closed** (Batch 1) |
| [AI-006](AI-006-incomplete-mcp-server-tool-suite.md) | Medium | AI | Incomplete MCP server tool suite (4 of 7 implemented) and custom JSON-RPC router | **Closed** (Batch 1) |
| [BE-001](BE-001-startup-create-all-race-condition.md) | High | Backend | Direct SQLAlchemy create_all called in FastAPI lifespan startup | **Closed** (Batch 3) |
| [BE-002](BE-002-unmocked-network-call-in-billing-test.md) | Medium | Backend | Unmocked HTTP request to invalid host in billing unit test causes test failure | **Closed** (Batch 3) |
| [FE-001](FE-001-outdated-nextjs-and-tailwind-versions.md) | Medium | Frontend | Frontend apps pinned to Next.js 15 and Tailwind CSS 3 instead of Next.js 16 and Tailwind 4 | **Closed** (Batch 3) |
| [FE-002](FE-002-eslint-deprecated-ignore-and-type-warnings.md) | Low | Frontend | Deprecated .eslintignore and 14 lint warnings with any types | **Closed** (Batch 3) |
| [INFRA-001](INFRA-001-missing-env-dev-template.md) | Medium | Infra | Missing .env.dev and .env.example environment files | **Closed** (Batch 2) |
| [INFRA-002](INFRA-002-conflicting-legacy-docker-compose.md) | Low | Infra | Stale duplicate docker-compose.yml with outdated dependency versions | **Closed** (Batch 2) |
| [K8S-001](K8S-001-networkpolicy-missing-litellm-egress.md) | High | K8s | Helm NetworkPolicy denies egress to LiteLLM AI Gateway | **Closed** (Batch 2) |
| [K8S-002](K8S-002-helm-chart-missing-resana-service-dependency.md) | Medium | K8s | Vitrin Helm chart does not declare resana-service umbrella dependency | **Closed** (Batch 2) |
| [ENV-001](ENV-001-ci-e2e-job-runs-vitest-instead-of-playwright.md) | High | Env | CI E2E stage runs Vitest with no-op instead of Playwright suite | **Closed** (Batch 2) |
| [ENV-002](ENV-002-ci-missing-mypy-and-strict-type-errors.md) | Medium | Env | CI omits mypy static type checking; 70 type errors in codebase | **Closed** (Batch 3) |
| [ENV-003](ENV-003-uv-windows-trampoline-script-execution.md) | Low | Env | uv executable trampolines fail to canonicalize path on Windows shell | **Closed** (Batch 3) |
| [ENV-004](ENV-004-ci-runtimes-outdated-and-trivy-non-blocking.md) | Medium | Env | CI workflows use outdated runtimes and Trivy scan disables exit code | **Closed** (Batch 2) |
| [DB-001](DB-001-missing-multi-tenant-schema-isolation-and-indexes.md) | Low | DB | Fact Ledger and resume models lack schema-level partitioning | **Closed** (Batch 2) |
