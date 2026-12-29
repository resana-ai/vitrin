# Vitrin (ویترین) Quickstart & End-to-End Validation Guide

This guide describes how to run and validate the Vitrin microservice services locally and verify core user flows against the engineering handbook standards and ratified constitution.

---

## 1. Prerequisites

- **Python**: 3.14+ managed via `uv` (`uv 0.6+`)
- **Node.js**: 22+ (LTS) with `pnpm` (`pnpm 9+`)
- **Docker & Docker Compose**: v2.28+ with buildx support
- **Local Infrastructure Containers**:
  - PostgreSQL 18 (with `uuid-ossp` and `pgcrypto`)
  - Valkey 9 (Redis compatible)
  - Redpanda Kafka (Kafka 3.8 compatible)
  - MinIO (S3 compatible for upload/render storage)

---

## 2. Local Environment Setup

### Step 1: Start Infrastructure Dependencies
```bash
docker compose up -d postgres valkey redpanda minio
```

Verify services:
- PostgreSQL: `localhost:5432` (database: `vitrin`, user: `resana`)
- Valkey: `localhost:6379`
- Redpanda Kafka: `localhost:9092` (Console: `localhost:8080`)
- MinIO: `localhost:9000` (Console: `localhost:9001`)

### Step 2: Initialize Database Migrations
```bash
cd apps/api
uv run alembic upgrade head
```

### Step 3: Run Backend Services (API + Workers)
In separate terminal tabs:
```bash
# Terminal 1: vitrin-api (includes vitrin-render)
cd apps/api
uv run uvicorn vitrin_api.main:app --host 0.0.0.0 --port 8000 --reload

# Terminal 2: vitrin-import worker
cd apps/import
uv run python -m vitrin_import.worker

# Terminal 3: vitrin-ai worker
cd apps/ai
uv run python -m vitrin_ai.worker
```

### Step 4: Run Frontend Applications
```bash
# Terminal 4: vitrin-web (Editor & Management)
cd apps/web
pnpm dev --port 3000

# Terminal 5: vitrin-pages (Public Showcase SSR)
cd apps/pages
pnpm dev --port 3001
```

---

## 3. End-to-End Validation Scenarios

### Scenario 1: Bilingual Master Résumé Creation & Autosave
1. **Action**: POST `/v1/resumes` to create a master résumé.
   ```bash
   curl -X POST http://localhost:8000/v1/resumes \
     -H "Content-Type: application/json" \
     -H "Authorization: Bearer <TEST_JWT>" \
     -d '{"title": "Ali Rezaei Master CV", "template_id": "ats_classic_v1", "languages": ["fa", "en"]}'
   ```
2. **Autosave Verification**: Send a JSON Patch mutation via PATCH `/v1/resumes/{id}` with `If-Match: "1"`.
3. **Expected Outcome**:
   - HTTP 200 with new `ETag: "2"`.
   - Content adheres to [`contracts/resume.v1.schema.json`](contracts/resume.v1.schema.json).
   - Autosave round-trip latency p95 < 300 ms.

### Scenario 2: Previous Résumé Import & Fact Ingestion
1. **Action**: Upload a Persian PDF résumé via POST `/v1/imports`.
   ```bash
   curl -X POST http://localhost:8000/v1/imports \
     -H "Authorization: Bearer <TEST_JWT>" \
     -F "kind=cv_file" \
     -F "file=@test_resume.pdf"
   ```
2. **Processing**: Worker `apps/import` parses file through Core `documents` and generates candidate facts.
3. **Confirmation**: Client polls `GET /v1/tasks/{task_id}` via SSE and calls POST `/v1/facts/{fact_id}/confirm`.
4. **Expected Outcome**:
   - Facts stored in `facts` table with `status = 'confirmed'`.
   - Provenance recorded as `cv_import`.

### Scenario 3: AI Analysis & Fact-Locked Bullet Rewrite
1. **Action**: Request analysis via POST `/v1/ai/analyze` and bullet rewrite via POST `/v1/ai/rewrite`.
2. **Fact-Lock Verification**:
   - `apps/ai` checks whether the bullet contains quantifiable metrics.
   - If missing, AI generates a question prompt: *"By what percentage did query latency decrease?"*
   - Once answered, the answer is saved as a fact with `user_answer` provenance.
   - Entailment check passes; suggestion returned with `fact_refs`.
3. **Expected Outcome**:
   - Suggestion status is `pending`.
   - Accepting suggestion creates a new immutable `ResumeVersion`.

### Scenario 4: ATS PDF/DOCX Export
1. **Action**: Request PDF export via POST `/v1/exports`.
   ```bash
   curl -X POST http://localhost:8000/v1/exports \
     -H "Content-Type: application/json" \
     -H "Authorization: Bearer <TEST_JWT>" \
     -d '{"version_id": "<VERSION_ID>", "format": "pdf", "language": "fa", "template_id": "ats_classic_v1"}'
   ```
2. **Expected Outcome**:
   - Output rendered using `Vazirmatn` font with RTL and bidi isolation.
   - File saved to MinIO with 30-day expiration.
   - Re-parse round-trip score ≥ 0.95.

### Scenario 5: Public Showcase Publishing & Contact Form
1. **Action**: Configure and publish page via POST `/v1/pages/publish`.
   ```bash
   curl -X POST http://localhost:8000/v1/pages/publish \
     -H "Authorization: Bearer <TEST_JWT>" \
     -d '{"status": "published"}'
   ```
2. **SSR Verification**: Open `http://localhost:3001/ali-rezaei` in browser.
   - Verify Persian RTL layout and theme selector (`day`, `night`, `dark-blue`).
   - Verify phone number, national ID, and birth date are completely absent.
3. **Contact Submission**: Submit message with self-hosted PoW nonce solution to POST `/v1/public/pages/ali-rezaei/contact`.
4. **Expected Outcome**:
   - Message lands in `page_messages` with status `new`.
   - Recipient email address is never exposed in client DOM.

---

## 4. Test Suite Execution Commands

Run full multi-tier verification matching handbook §9 requirements:

```bash
# 1. Backend Linting & Strict Typing
cd apps/api
uv run ruff check .
uv run ruff format --check .
uv run mypy --strict .

# 2. Backend Unit & Property Tests (Coverage >= 85%)
uv run pytest tests/unit --cov=vitrin_api --cov-report=term-missing

# 3. Backend Integration Tests (Testcontainers)
uv run pytest tests/integration

# 4. Frontend Type Checking & Unit Tests
cd ../../apps/web
pnpm tsc --noEmit
pnpm test:unit

cd ../pages
pnpm tsc --noEmit
pnpm test:unit

# 5. Playwright E2E & WCAG 2.2 AA Accessibility Audits
pnpm test:e2e:a11y

# 6. Contract Conformance (Schemathesis)
uv run schemathesis run http://localhost:8000/v1/openapi.json --checks all
```
