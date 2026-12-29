# Missing .env.dev and .env.example Environment Files

**Severity:** Medium
**Area:** Infra
**Evidence:**
- Root repository filesystem: No `.env`, `.env.dev`, or `.env.example` file exists.

**Description:**
Developers onboarding to Vitrin have no template environment file to reference for running the API, workers, or Next.js applications locally. Crucial connection variables for PostgreSQL, Valkey, Redpanda, MinIO, and LiteLLM must be guessed by reading `compose.yaml` or container configs.

**Impact:**
Increases friction during local developer setup, leads to misconfigured services, and leaves platform AI requirements undocumented at the environment level.

**Remediation:**
Commit a canonical `.env.example` at the repository root containing development defaults for local database, cache, message broker, and the shared LiteLLM gateway (`LITELLM_BASE_URL`, `LITELLM_API_KEY`, etc.). Document its setup in `docs/rules/build-and-run-guide.md`.

**Related:**
- [docs/rules/build-and-run-guide.md §3.1](file:///c:/Users/Mohammad/.antigravity-profiles/Farhad/home/Desktop/pendings/resana-pack/vitrin/docs/rules/build-and-run-guide.md#31-environment-variables)
- [AI-003](AI-003-missing-litellm-client-and-env-vars.md)
