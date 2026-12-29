# Tasks: Vitrin Market Readiness & Full-Stack Convergence

**Branch**: `002-vitrin-market-readiness` | **Spec**: [specs/spec.md](../../specs/spec.md) | **Plan**: [plan.md](plan.md)
**Rules**: `docs/rules/*`

---

## Phase 1: Foundation, Runtime Bug Fixes & DB Automation (Priority: P0 🚨 Blocker)

**Purpose**: Fix fatal runtime errors, automate database migrations on startup, and align API request contracts with the specification.

- [X] T101 [P] Fix fatal runtime crash in `apps/api/src/vitrin_api/api/v1/ai.py` by removing invalid `await` on synchronous `rewriter.rewrite(body.bullet_text, facts_dict)`.
- [X] T102 [P] Implement automated Alembic migration runner on FastAPI startup lifespan in `apps/api/src/vitrin_api/main.py` ensuring tables exist on clean container launch.
- [X] T103 [P] Update `/v1/resumes/{id}` PATCH handler in `apps/api/src/vitrin_api/api/v1/resumes.py` to support RFC 6902 JSON Patch arrays (`application/json-patch+json`) alongside dictionary updates.
- [X] T104 [P] Update `load/k6_autosave.js` to ensure payload alignment and verify load test compatibility.
- [X] T105 [P] Create comprehensive route tests for `/v1/ai/rewrite`, `/v1/ai/analyze`, and `/v1/ai/translate` in `apps/api/tests/unit/test_ai_routes.py`.

**Checkpoint**: Core API runs without runtime crashes, migrations execute automatically, and patch contracts conform to spec.

---

## Phase 2: Next.js Proxy & Full Frontend-Backend Connectivity (Priority: P1 🎯 MVP)

**Purpose**: Connect client applications to live backend APIs, eliminate hardcoded mock states, and configure reverse proxies.

- [X] T106 [P] Configure `rewrites()` in `apps/web/next.config.ts` forwarding `/v1/:path*` to `process.env.API_INTERNAL_URL || "http://localhost:8000"`.
- [X] T107 [P] Configure `rewrites()` in `apps/pages/next.config.ts` forwarding `/v1/:path*` to `process.env.API_INTERNAL_URL || "http://localhost:8000"`.
- [X] T108 [P] Replace hardcoded `http://localhost:8000` URLs across all web components in `apps/web` (`useAutosave.ts`, `editor/page.tsx`, `manager/page.tsx`, `AdminSettingsModal.tsx`, `TailoringDesk.tsx`, `support/page.tsx`) with relative `/v1/...` paths.
- [X] T109 Wire public profile SSR in `apps/pages/app/[username]/page.tsx` to fetch dynamic candidate data from `GET /v1/public/pages/{username}` with graceful 404 handling.
- [X] T110 Wire resume editor in `apps/web/app/editor/page.tsx` to dynamically load resume records by ID via `GET /v1/resumes/{id}` or create a new master resume via `POST /v1/resumes`.
- [X] T111 Wire page builder in `apps/web/app/page-builder/page.tsx` to call live backend endpoints: `PUT /v1/pages`, `POST /v1/pages/publish`, and persistent share links via `POST /v1/share-links` (eliminating `Math.random()` fake tokens).
- [X] T112 Wire file import UI in `apps/web/app/import/page.tsx` with real HTML file inputs for PDF/DOCX and LinkedIn ZIP, dispatching multipart form data to `POST /v1/imports`.
- [X] T113 Wire tailoring workspace in `apps/web/app/tailor/components/TailoringDesk.tsx` to invoke persistent endpoints `POST /v1/ai/tailor` and `POST /v1/cover-letters`.
- [X] T114 Fix fact confirmation endpoint path in `apps/web/app/import/components/FactReviewCards.tsx` from `/api/v1/facts/${id}/confirm` to `/v1/facts/${id}/confirm`.

**Checkpoint**: Both Next.js frontend applications communicate seamlessly with `vitrin-api` with zero hardcoded mock states.

---

## Phase 3: Resana Core Platform Adapters & Security (Priority: P1)

**Purpose**: Implement real integration adapters for Resana Core platform microservices (`identity`, `billing`, `files`, `comms`).

- [X] T115 [P] Implement OIDC Bearer token validation middleware in `packages/py-common/src/py_common/auth/middleware.py` verifying JWT signatures, extracting `tenant_id` and `user_id`, with fallback to dev headers in local mode.
- [X] T116 Wire `get_current_user_and_tenant` dependency in `apps/api/src/vitrin_api/api/v1/resumes.py` to utilize the OIDC auth extractor.
- [X] T117 [P] Implement `BillingClient` in `packages/py-common/src/py_common/clients/billing.py` checking plan entitlements (`GET /platform/v1/entitlements`) and recording usage (`POST /platform/v1/usage`).
- [X] T118 [P] Implement `FilesClient` in `packages/py-common/src/py_common/clients/files.py` providing S3/MinIO pre-signed upload and download URLs.
- [X] T119 [P] Implement `CommsClient` in `packages/py-common/src/py_common/clients/comms.py` for transactional notifications on contact form submissions and import completions.

**Checkpoint**: Vitrin securely integrates with Resana Core platform services under tenant isolation and quota governance.

---

## Phase 4: Asynchronous Kafka Worker Pipeline (Priority: P2)

**Purpose**: Activate event-driven task processing across `vitrin-ai` and `vitrin-import` workers.

- [X] T120 [P] Implement active Kafka consumer loop in `apps/ai/src/vitrin_ai/worker.py` using `aiokafka`, consuming `vitrin-int.tasks` and emitting to `vitrin-int.results`.
- [X] T121 [P] Implement active Kafka consumer loop in `apps/import/src/vitrin_import/worker.py` for document parsing and repository ingestion.
- [X] T122 Implement background Transactional Outbox forwarder in `apps/api/src/vitrin_api/services/outbox_publisher.py` polling `outbox_events` and publishing to Kafka.
- [X] T123 Implement `GET /v1/tasks/{id}` endpoint with Server-Sent Events (SSE) support in `apps/api/src/vitrin_api/api/v1/tasks.py`.
- [X] T124 Implement automatic fallback to synchronous task execution in `vitrin-api` when Kafka bootstrap broker is unreachable.

**Checkpoint**: Background tasks execute asynchronously over Kafka with client SSE tracking and resilient fallback.

---

## Phase 5: Enhanced AI Pipeline & Evaluation (Priority: P2)

**Purpose**: Upgrade bilingual translation to true LLM processing and expand Fact-Lock evaluation coverage.

- [X] T125 Upgrade `BilingualTranslator` in `apps/ai/src/vitrin_ai/pipeline/translator.py` to leverage Gemini GenAI for fluent translation while strictly enforcing glossary pairs.
- [X] T126 Expand golden evaluation suite in `apps/ai/tests/eval/test_golden_eval.py` to test a diverse set of real-world bilingual resume bullets against entity hallucination.

**Checkpoint**: AI produces natural, idiomatically accurate translations with guaranteed Fact-Lock compliance.

---

## Phase 6: Multi-Tier Verification & Release Packaging (Priority: P3)

**Purpose**: Validate end-to-end user journeys, verify container health, and ensure 100% compliance with engineering rules.

- [X] T127 Execute full backend test suite (`pytest`) verifying 100% pass rate across unit, route, and integration tests.
- [X] T128 Implement end-to-end integration test in `apps/api/tests/integration/test_full_journey.py` covering: Resume Creation -> Fact Confirmation -> AI Rewrite -> PDF Export -> Public Showcase Visit -> PoW Verification.
- [X] T129 Verify Docker Compose stack health (`livez`, `readyz`) with automated schema migrations.

**Checkpoint**: Production-ready release verified across all quality gates.

---

## User Story & Dependency Graph

```mermaid
flowchart TD
  P1["Phase 1: Runtime Bug Fixes & DB Automation (P0)"] --> P2["Phase 2: Next.js Proxy & Frontend Connectivity (P1)"]
  P1 --> P3["Phase 3: Platform Adapters & Security (P1)"]
  P1 & P3 --> P4["Phase 4: Asynchronous Kafka Pipeline (P2)"]
  P1 --> P5["Phase 5: Enhanced AI Pipeline (P2)"]
  P2 & P3 & P4 & P5 --> P6["Phase 6: Multi-Tier Verification (P3)"]
```

---

## Implementation Strategy

1. **Sprint 1 (Immediate - Blocker Fixes)**: Complete Phase 1 (T101-T105). Eliminates the runtime `TypeError` in bullet rewriting, enables automatic database schema migration, and standardizes autosave patch handling.
2. **Sprint 2 (Frontend Connectivity)**: Complete Phase 2 (T106-T114). Configures Next.js rewrites, removes hardcoded URLs, and connects real UI components to backend endpoints.
3. **Sprint 3 (Platform & Security)**: Complete Phase 3 (T115-T119). Establishes genuine OIDC auth, billing quota validation, files, and comms adapters.
4. **Sprint 4 (Workers & Async Tasks)**: Complete Phase 4 (T120-T124) and Phase 5 (T125-T126). Activates Kafka workers, SSE task tracking, and GenAI translation.
5. **Sprint 5 (Release Verification)**: Complete Phase 6 (T127-T129). Multi-tier end-to-end validation.
