# Tasks: Vitrin MVP - Your Professional Showcase

**Branch**: `001-vitrin-mvp` | **Spec**: [specs/001-vitrin-mvp/spec.md](spec.md) | **Plan**: [specs/001-vitrin-mvp/plan.md](plan.md)
**Rules**: docs/rules
---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Repository initialization, workspace configuration, and tooling setup according to engineering handbook standards.

- [X] T001 Initialize uv monorepo workspace with `pyproject.toml` at repository root defining packages `apps/api`, `apps/import`, `apps/ai`, and `packages/py-common`
- [X] T002 [P] Configure Python linting, formatting, and type-checking via `ruff.toml` and `mypy.ini` with `--strict`
- [X] T003 [P] Configure Node.js pnpm workspace with `pnpm-workspace.yaml` containing `apps/web` and `apps/pages`
- [X] T004 [P] Configure frontend linting, formatting, and TypeScript config in `package.json`, `.eslintrc.json`, and `tsconfig.json`
- [X] T005 [P] Setup local development container infrastructure in `docker-compose.yaml` (PostgreSQL 18, Valkey 9, Redpanda Kafka, MinIO S3)
- [X] T006 [P] Package and install offline self-hosted fonts in `apps/web/public/fonts/` and `apps/pages/public/fonts/` (`IRANYekan`, `Vazirmatn`, `Cube`, `Sora`)

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core application infrastructure, database persistence, messaging channels, and client foundations required before implementing user stories.

**⚠️ CRITICAL**: All user story implementations depend on this foundational phase.

- [X] T007 Setup PostgreSQL 18 async database engine, session management, and tenant RLS middleware in `packages/py-common/src/py_common/db/session.py`
- [X] T008 [P] Implement RFC 9457 Problem Details error models and exception handlers in `packages/py-common/src/py_common/errors.py`
- [X] T009 [P] Implement base SQLAlchemy declarative models with `id` (UUID), `tenant_id` (UUID), and audit timestamps in `packages/py-common/src/py_common/db/base.py`
- [X] T010 [P] Setup Valkey client for distributed locks and 24-hour `Idempotency-Key` validation in `packages/py-common/src/py_common/cache/valkey.py`
- [X] T011 [P] Implement Kafka producer and Transactional Outbox pattern publisher in `packages/py-common/src/py_common/events/outbox.py`
- [X] T012 [P] Implement private Kafka task queue dispatcher and consumer helpers for `vitrin-int.tasks` and `vitrin-int.results` in `packages/py-common/src/py_common/events/tasks.py`
- [X] T013 Setup Alembic migration environment in `apps/api/alembic/` configured for Expand-Migrate-Contract lifecycle
- [X] T014 Initialize Next.js 16 App Router shell for `apps/web` with Tailwind CSS 4, `@resana/ui`, 3 themes (`day`, `night`, `dark-blue`), and pre-hydration anti-FOUC script in `apps/web/app/layout.tsx`
- [X] T015 [P] Initialize Next.js 16 App Router shell for `apps/pages` with Tailwind CSS 4, standalone output, and anti-FOUC script in `apps/pages/app/layout.tsx`

**Checkpoint**: Foundation ready. User stories can now be implemented independently.

---

## Phase 3: User Story 1 - Bilingual Master Résumé & Interactive Editor (Priority: P1) 🎯 MVP

**Goal**: Enable users to create, autosave, version, and manage structured bilingual master résumés conforming to `resume.v1` schema with live template preview and localized typography.

**Independent Test**: Create a master résumé via REST API, issue JSON Patch autosave updates, verify `ETag` optimistic concurrency locking, and preview the bilingual layout in `vitrin-web` with `day`, `night`, and `dark-blue` themes.

### Tests for User Story 1
- [X] T016 [P] [US1] Unit and contract tests for `/v1/resumes` CRUD and JSON Patch autosave in `apps/api/tests/unit/test_resumes.py`
- [X] T017 [P] [US1] Frontend component test for bilingual block editor and theme switching in `apps/web/tests/unit/test_editor.test.tsx`

### Implementation for User Story 1
- [X] T018 [P] [US1] Create `Resume` SQLAlchemy model with `kind` (`master`/`variant`), `languages` (`ARRAY['fa','en']`), `version` (int), and RLS on `tenant_id` in `apps/api/src/vitrin_api/models/resume.py`
- [X] T019 [P] [US1] Create `ResumeVersion` model with `version_no` (int), `content` (JSONB conforming to `resume.v1`), and `UNIQUE(resume_id, version_no)` in `apps/api/src/vitrin_api/models/resume_version.py`
- [X] T020 [US1] Create Pydantic v2 schemas for `resume.v1` document model in `packages/py-common/src/py_common/schemas/resume_v1.py`
- [X] T021 [US1] Implement `ResumeService` handling master creation, snapshot branching, and JSON Patch application in `apps/api/src/vitrin_api/services/resume_service.py`
- [X] T022 [US1] Implement FastAPI routes for `GET /v1/resumes`, `POST /v1/resumes`, and `PATCH /v1/resumes/{id}` with `If-Match` ETag validation in `apps/api/src/vitrin_api/api/v1/resumes.py`
- [X] T023 [US1] Build bilingual résumé block editor UI with side-by-side fa/en fields and ZWNJ support in `apps/web/app/editor/components/BlockEditor.tsx`
- [X] T024 [US1] Build live template preview component with ATS single-column layout in `apps/web/app/editor/components/LivePreview.tsx`
- [X] T025 [US1] Implement autosave hook with 300ms debouncing and optimistic concurrency in `apps/web/app/editor/hooks/useAutosave.ts`

**Checkpoint**: User Story 1 is fully functional as a standalone bilingual editor MVP.

---

## Phase 4: User Story 2 - Multi-Source Career Ingestion & Fact Ledger (Priority: P1) 🎯 MVP

**Goal**: Ingest previous résumés (PDF/DOCX), LinkedIn export ZIP archives, and GitHub repositories into atomic facts stored in the user's Fact Ledger with full provenance.

**Independent Test**: Upload a sample PDF résumé, execute the extraction worker, confirm candidate facts into `facts` table, and verify LinkedIn ZIP files are purged within 24 hours.

### Tests for User Story 2
- [X] T026 [P] [US2] Unit test for PDF extraction and LinkedIn CSV parser in `apps/import/tests/unit/test_parsers.py`
- [X] T027 [P] [US2] Integration test for Fact Ledger state transitions (`pending` -> `confirmed`) in `apps/api/tests/integration/test_fact_ledger.py`

### Implementation for User Story 2
- [X] T028 [P] [US2] Create `Fact` model with `type` in (`employment`, `education`, `project`, `skill`, `metric`, `certificate`, `language`, `award`), `status` in (`confirmed`, `pending`, `rejected`), and `provenance` in `apps/api/src/vitrin_api/models/fact.py`
- [X] T029 [P] [US2] Create `ImportTask` model with `kind` in (`cv_file`, `text`, `linkedin_export`, `github`, `profile`) and `status` in (`uploaded`, `scanning`, `parsing`, `ready`, `applied`, `discarded`, `failed`) in `apps/api/src/vitrin_api/models/import_task.py`
- [X] T030 [P] [US2] Create `RepoInsight` model for GitHub analysis with `own_commits` and `evidence_urls` in `apps/api/src/vitrin_api/models/repo_insight.py`
- [X] T031 [US2] Implement PDF and DOCX document parser service in `apps/import/src/vitrin_import/parsers/cv_parser.py`
- [X] T032 [US2] Implement LinkedIn export ZIP parser reading only professional CSVs (`Positions.csv`, `Education.csv`, `Skills.csv`) and scheduling 24h file purge in `apps/import/src/vitrin_import/parsers/linkedin_parser.py`
- [X] T033 [US2] Implement GitHub repository analyzer evaluating languages, manifest dependencies, and authored commit counts in `apps/import/src/vitrin_import/parsers/github_parser.py`
- [X] T034 [US2] Implement Kafka consumer worker for `vitrin-int.tasks` import kinds in `apps/import/src/vitrin_import/worker.py`
- [X] T035 [US2] Implement API routes for `POST /v1/imports`, `GET /v1/facts`, and `POST /v1/facts/{id}/confirm` in `apps/api/src/vitrin_api/api/v1/facts.py`
- [X] T036 [US2] Build fact confirmation cards and conflict resolution UI in `apps/web/app/import/components/FactReviewCards.tsx`

**Checkpoint**: User Stories 1 and 2 deliver an end-to-end import-to-editor experience.

---

## Phase 5: User Story 3 - AI Quality Analysis, Fact-Lock Rewriting & Translation (Priority: P2)

**Goal**: Provide deterministic ATS scoring, Fact-Locked bullet rewriting (querying users for missing numbers rather than hallucinating), and glossary-consistent fa↔en translation.

**Independent Test**: Trigger an ATS score evaluation, request a bullet rewrite for an unquantified achievement, verify the AI returns a structured question prompt, and confirm translated text maintains 100% glossary consistency.

### Tests for User Story 3
- [X] T037 [P] [US3] Unit tests for ATS scoring rubric and deterministic entity validator in `apps/ai/tests/unit/test_fact_lock.py`
- [X] T038 [P] [US3] Golden evaluation test evaluating 400 sample résumés against zero unsupported entities in `apps/ai/tests/eval/test_golden_eval.py`

### Implementation for User Story 3
- [X] T039 [P] [US3] Create `Analysis` model with `score` (0-100), `category_scores` (JSONB), and `findings` (JSONB) in `apps/api/src/vitrin_api/models/analysis.py`
- [X] T040 [P] [US3] Create `Suggestion` model with `path`, `before`, `after`, `fact_refs` (UUID[]), and `status` in (`pending`, `accepted`, `edited`, `rejected`, `stale`, `blocked`) in `apps/api/src/vitrin_api/models/suggestion.py`
- [X] T041 [P] [US3] Create `GlossaryTerm` model with `kind` in (`company`, `university`, `title`, `name`, `term`) and bilingual `fa`/`en` pairs in `apps/api/src/vitrin_api/models/glossary.py`
- [X] T042 [US3] Implement deterministic ATS rule checker (headings, layout, contact completeness, date formats) in `apps/ai/src/vitrin_ai/pipeline/ats_checker.py`
- [X] T043 [US3] Implement Fact-Lock two-tier validator: deterministic entity matcher and NLI entailment judge in `apps/ai/src/vitrin_ai/fact_lock/validator.py`
- [X] T044 [US3] Implement bullet rewriter with interactive metric questioning prompt (`prompts/vitrin/rewrite@v1`) in `apps/ai/src/vitrin_ai/pipeline/rewriter.py`
- [X] T045 [US3] Implement bilingual translator adhering strictly to system and user glossary terms in `apps/ai/src/vitrin_ai/pipeline/translator.py`
- [X] T046 [US3] Implement Kafka consumer worker for AI tasks in `apps/ai/src/vitrin_ai/worker.py`
- [X] T047 [US3] Implement API routes for `POST /v1/ai/analyze`, `POST /v1/ai/rewrite`, and `POST /v1/ai/translate` in `apps/api/src/vitrin_api/api/v1/ai.py`
- [X] T048 [US3] Build ATS score breakdown panel and suggestion diff review drawer in `apps/web/app/editor/components/AnalysisPanel.tsx`

**Checkpoint**: AI analysis, rewriting, and translation are fully functional under strict Fact-Lock governance.

---

## Phase 6: User Story 4 - Job Posting Tailoring & Fact-Grounded Cover Letter (Priority: P2)

**Goal**: Allow candidates to paste a job posting, compute requirement coverage without hallucinating missing skills, derive a tailored résumé variant, and generate a grounded cover letter.

**Independent Test**: Submit a job posting text, verify requirements are extracted into `JobSnapshot`, generate a tailored variant containing only confirmed facts, and verify cover letter references at least two specific posting requirements.

### Tests for User Story 4
- [X] T049 [P] [US4] Unit test for requirement extraction and coverage calculation in `apps/ai/tests/unit/test_tailor.py`
- [X] T050 [P] [US4] Integration test for tailored variant creation and cover letter generation in `apps/api/tests/integration/test_tailoring.py`

### Implementation for User Story 4
- [X] T051 [P] [US4] Create `JobSnapshot` model with `source` in (`text`, `url`, `jaryan`), `text_hash` (SHA-256), and `requirements` (JSONB) in `apps/api/src/vitrin_api/models/job_snapshot.py`
- [X] T052 [P] [US4] Create `Tailoring` model with `master_id`, `variant_id`, and `coverage` (`{have, maybe, missing}`) in `apps/api/src/vitrin_api/models/tailoring.py`
- [X] T053 [P] [US4] Create `CoverLetter` model with `tone` in (`formal`, `conversational`, `concise`), `length` in (`short`, `standard`), and `fact_refs` (UUID[]) in `apps/api/src/vitrin_api/models/cover_letter.py`
- [X] T054 [US4] Implement job requirement extraction service mapping skills to standardized taxonomy in `apps/ai/src/vitrin_ai/pipeline/job_matcher.py`
- [X] T055 [US4] Implement tailoring generation pipeline ordering bullets and selecting relevant facts in `apps/ai/src/vitrin_ai/pipeline/tailor.py`
- [X] T056 [US4] Implement cover letter generator referencing candidate facts and posting requirements in `apps/ai/src/vitrin_ai/pipeline/cover_letter.py`
- [X] T057 [US4] Implement API routes for `POST /v1/ai/tailor` and `POST /v1/cover-letters` in `apps/api/src/vitrin_api/api/v1/tailor.py`
- [X] T058 [US4] Build three-column tailoring desk UI (posting | coverage report | tailored résumé) in `apps/web/app/tailor/components/TailoringDesk.tsx`

**Checkpoint**: Job tailoring and cover letters are operational with zero unconfirmed entity additions.

---

## Phase 7: User Story 5 - ATS Document Render & Export Engine (Priority: P2)

**Goal**: Render pixel-perfect, ATS-compliant Persian and English PDF and DOCX files using local `Vazirmatn` fonts, bidi text isolation, and automated round-trip re-parse score validation.

**Independent Test**: Export a Persian résumé to PDF and DOCX via POST `/v1/exports`, re-parse the generated document through the CV parser, and verify the round-trip fidelity score is ≥ 0.95.

### Tests for User Story 5
- [X] T059 [P] [US5] Unit test for PDF HTML template rendering with Persian typography in `apps/api/tests/unit/test_render.py`
- [X] T060 [P] [US5] Round-trip re-parse fidelity test verifying machine readability in `apps/api/tests/integration/test_export_roundtrip.py`

### Implementation for User Story 5
- [X] T061 [P] [US5] Create `Export` model with `format` in (`pdf`, `docx`, `txt`), `language` in (`fa`, `en`), `paper_size` in (`A4`, `Letter`), and `round_trip_score` (float) in `apps/api/src/vitrin_api/models/export.py`
- [X] T062 [US5] Implement HTML/CSS ATS template bundle with `Vazirmatn` font, native RTL, and bidi isolation in `apps/api/src/vitrin_api/render/templates/ats_classic.html`
- [X] T063 [US5] Implement PDF render module using WeasyPrint with embedded font subsets and metadata in `apps/api/src/vitrin_api/render/pdf_renderer.py`
- [X] T064 [US5] Implement DOCX export generator with structured tables and Persian styles in `apps/api/src/vitrin_api/render/docx_renderer.py`
- [X] T065 [US5] Implement automated round-trip re-parse fidelity scorer in `apps/api/src/vitrin_api/render/fidelity_checker.py`
- [X] T066 [US5] Implement API routes for `POST /v1/exports` and `GET /v1/exports/{id}` in `apps/api/src/vitrin_api/api/v1/exports.py`
- [X] T067 [US5] Build export modal with paper size selection (A4/Letter), language switcher, and download trigger in `apps/web/app/editor/components/ExportModal.tsx`

**Checkpoint**: High-quality ATS PDF/DOCX export engine is fully verified.

---

## Phase 8: User Story 6 - Public Professional Showcase (`vitrin-pages`), Contact Form & Share Links (Priority: P3)

**Goal**: Host public professional pages at `vitrin.resana.ai/<username>` with SSR edge caching, self-hosted PoW CAPTCHA contact inbox, cookie-less view stats, and expiring share links.

**Independent Test**: Publish a public page, verify SSR response headers and concealed contact PII, solve PoW challenge to send a contact message, and create an expiring share link.

### Tests for User Story 6
- [X] T068 [P] [US6] Unit test for Proof-of-Work SHA-256 challenge generation and verification in `apps/api/tests/unit/test_pow_captcha.py`
- [X] T069 [P] [US6] SSR snapshot and accessibility test for public profile route in `apps/pages/tests/unit/test_profile_page.test.tsx`

### Implementation for User Story 6
- [X] T070 [P] [US6] Create `Page` model with `username` (unique slug), `status` in (`draft`, `published`, `unlisted`, `unpublished`, `suspended`), `theme` in (`day`, `night`, `dark-blue`), and `contact_enabled` in `apps/api/src/vitrin_api/models/page.py`
- [X] T071 [P] [US6] Create `PageMessage` model with `sender_contact_hash` (SHA-256), `spam_score` (float), and `status` in (`new`, `read`, `archived`, `spam`) in `apps/api/src/vitrin_api/models/page_message.py`
- [X] T072 [P] [US6] Create `PageStatDaily` model with `uniques_hll` (ByteA HyperLogLog) and `referrers` (JSONB) in `apps/api/src/vitrin_api/models/page_stat.py`
- [X] T073 [P] [US6] Create `ShareLink` model with `token_hash` (SHA-256), `mode` in (`latest`, `fixed_version`), and `expires_at` in `apps/api/src/vitrin_api/models/share_link.py`
- [X] T074 [US6] Implement PoW challenge service and spam filter for public messages in `apps/api/src/vitrin_api/services/contact_service.py`
- [X] T075 [US6] Implement API routes for `PUT /v1/pages`, `POST /v1/pages/publish`, `GET /v1/public/pages/{username}`, and `POST /v1/public/pages/{username}/contact` in `apps/api/src/vitrin_api/api/v1/pages.py`
- [X] T076 [US6] Build public SSR showcase page with JSON-LD `ProfilePage` schema and OG metadata in `apps/pages/app/[username]/page.tsx`
- [X] T077 [US6] Build visitor contact form with in-browser WebWorker PoW challenge solver in `apps/pages/app/[username]/components/ContactForm.tsx`
- [X] T078 [US6] Build page builder and share link management view in `apps/web/app/page-builder/page.tsx`

**Checkpoint**: Public profile showcases and contact inboxes are operational.

---

## Phase 9: User Story 7 - MCP Server Interface & Ecosystem Integration (Priority: P3)

**Goal**: Expose Vitrin's master résumé, Fact Ledger, and tailoring engine via Model Context Protocol tools over Streamable HTTP on `/mcp`.

**Independent Test**: Connect an MCP client to `http://localhost:8000/mcp`, execute `get_master_resume`, `query_fact_ledger`, and `tailor_resume_for_job`, and verify tool payloads conform to [`contracts/mcp-tools.json`](contracts/mcp-tools.json).

### Tests for User Story 7
- [X] T079 [P] [US7] Integration test for MCP tool discovery and execution on `/mcp` in `apps/api/tests/integration/test_mcp.py`

### Implementation for User Story 7
- [X] T080 [US7] Implement MCP Streamable HTTP server mounted on `/mcp` using Python MCP SDK in `apps/api/src/vitrin_api/mcp/server.py`
- [X] T081 [US7] Implement MCP tool `get_master_resume` returning active `resume.v1` document in `apps/api/src/vitrin_api/mcp/tools/resume.py`
- [X] T082 [US7] Implement MCP tool `query_fact_ledger` querying confirmed facts in `apps/api/src/vitrin_api/mcp/tools/facts.py`
- [X] T083 [US7] Implement MCP tool `tailor_resume_for_job` triggering async tailoring in `apps/api/src/vitrin_api/mcp/tools/tailor.py`
- [X] T084 [US7] Implement MCP tool `create_share_link` creating expiring recruiter links in `apps/api/src/vitrin_api/mcp/tools/share.py`

**Checkpoint**: MCP server tools are fully integrated and accessible to external agents.

---

## Phase 10: Polish & Cross-Cutting Concerns

**Purpose**: Multi-tier quality gate verification, CI/CD pipelines, containerization, and release compliance.

- [X] T085 [P] Implement multi-stage Dockerfiles for `apps/api`, `apps/import`, `apps/ai`, `apps/web`, and `apps/pages` executing as unprivileged user (UID 10001) in `deploy/docker/`
- [X] T086 [P] Create Helm chart packaging on shared library `resana-service` in `deploy/helm/vitrin/`
- [X] T087 [P] Create GitHub Actions CI workflow covering linting, test suites, multi-arch builds, cosign image signing, and Syft SBOM generation in `.github/workflows/ci.yaml`
- [X] T088 [P] Implement Playwright E2E test suite covering complete user journey from import to publish in `tests/e2e/test_journey.spec.ts`
- [X] T089 [P] Implement automated axe-core accessibility tests validating WCAG 2.2 AA across `day`, `night`, and `dark-blue` themes in `tests/e2e/test_a11y.spec.ts`
- [X] T090 [P] Implement k6 load test script verifying autosave p95 latency < 300ms in `load/k6_autosave.js`
- [X] T091 [P] Generate architecture diagrams in CI with Python `diagrams` library adhering to Resana palette in `docs/architecture/generate_diagrams.py`
- [X] T092 Execute end-to-end quickstart validation scenarios following `specs/001-vitrin-mvp/quickstart.md`

---

## Dependencies & Execution Order

### Phase Dependencies
- **Phase 1 (Setup)**: Can start immediately.
- **Phase 2 (Foundational)**: Depends on Phase 1 completion. **Blocks all User Stories**.
- **Phase 3 (User Story 1 - P1 🎯 MVP)**: Depends on Phase 2. No dependencies on other stories.
- **Phase 4 (User Story 2 - P1 🎯 MVP)**: Depends on Phase 2. Integrates with US1 models.
- **Phase 5 (User Story 3 - P2)**: Depends on Phase 3 and Phase 4 completion (requires Master Résumé and Fact Ledger).
- **Phase 6 (User Story 4 - P2)**: Depends on Phase 5 completion (requires Fact Lock & AI pipeline).
- **Phase 7 (User Story 5 - P2)**: Depends on Phase 3 completion (renders `resume.v1` documents).
- **Phase 8 (User Story 6 - P3)**: Depends on Phase 3 and Phase 7 completion (needs export downloads).
- **Phase 9 (User Story 7 - P3)**: Depends on Phase 3, 4, and 6 completion.
- **Phase 10 (Polish)**: Depends on completion of target user stories.

### User Story Dependency Graph

```mermaid
flowchart TD
  P1["Phase 1: Setup"] --> P2["Phase 2: Foundational"]
  P2 --> US1["US1: Bilingual Master Résumé & Editor (P1 MVP)"]
  P2 --> US2["US2: Import & Fact Ledger (P1 MVP)"]
  US1 & US2 --> US3["US3: AI Analysis & Fact-Lock Rewriting (P2)"]
  US3 --> US4["US4: Job Tailoring & Cover Letter (P2)"]
  US1 --> US5["US5: ATS Render & Export Engine (P2)"]
  US1 & US5 --> US6["US6: Public Showcase & Share Links (P3)"]
  US1 & US2 & US4 --> US7["US7: MCP Server Interface (P3)"]
  US1 & US2 & US3 & US4 & US5 & US6 & US7 --> P10["Phase 10: Polish & CI/CD Gates"]
```

---

## Parallel Execution Opportunities

- **Phase 1 (Setup)**: T002, T003, T004, T005, and T006 can execute concurrently.
- **Phase 2 (Foundational)**: T008, T009, T010, T011, T012, T015 can execute concurrently.
- **Phase 3 (US1)**: Model tasks (T018, T019) and tests (T016, T017) can execute concurrently before service implementation.
- **Phase 4 (US2)**: Parsers (T031, T032, T033) can be built in parallel.
- **Phase 5 (US3)**: Fact-Lock validator (T043), rewriter (T044), and translator (T045) can be implemented in parallel.
- **Phase 10 (Polish)**: Dockerfiles (T085), Helm charts (T086), CI workflow (T087), Playwright tests (T088, T089), and k6 scripts (T090) can be executed in parallel.

---

## Implementation Strategy

### MVP Scope (Phases 1, 2, 3, and 4)
Deliver the core value proposition:
1. Complete Phase 1 (Setup) and Phase 2 (Foundational).
2. Complete Phase 3 (US1: Bilingual Master Résumé & Interactive Editor).
3. Complete Phase 4 (US2: Multi-Source Import & Fact Ledger).
4. **Validation Checkpoint**: User can import a PDF/DOCX or LinkedIn ZIP, confirm facts, edit their bilingual master résumé with live ATS preview, and save changes.

### Incremental Feature Delivery
- **Increment 2**: Add Phase 5 (AI Analysis & Fact-Lock Rewriting) and Phase 7 (PDF/DOCX ATS Export).
- **Increment 3**: Add Phase 6 (Job Posting Tailoring & Cover Letters).
- **Increment 4**: Add Phase 8 (Public Showcase `vitrin-pages` & Share Links) and Phase 9 (MCP Server).
- **Final Delivery**: Complete Phase 10 (Multi-tier tests, load tests, signed OCI release).
