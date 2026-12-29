# Implementation Plan: Vitrin MVP - Your Professional Showcase

**Branch**: `001-vitrin-mvp` | **Date**: 2026-10-09 | **Spec**: [specs/001-vitrin-mvp/spec.md](spec.md)

**Input**: Feature specification from `specs/001-vitrin-mvp/spec.md`, bound by `docs/rules/engineering-handbook.md`, `docs/rules/theme-and-i18n.md`, and ratified `constitution.md`.

---

## Summary

Vitrin (ویترین) is the professional showcase and bilingual résumé platform of the Resana Pack ecosystem. It enables job seekers, freelancers, and students to import career history from previous résumés, LinkedIn data exports, and GitHub repositories into an authentic, structured master résumé (`resume.v1` schema). The platform provides ATS readability analysis, AI bullet rewriting under strict Fact-Lock guarantees (prompting users for missing metrics instead of inventing them), synchronized fa↔en translation, posting-tailoring, ATS-compliant PDF/DOCX exports, and a public professional profile page (`vitrin.resana.ai/<username>`) with privacy-preserving view analytics and a self-hosted Proof-of-Work CAPTCHA contact form.

All services are built strictly in accordance with the Resana Engineering Handbook: the backend and workers run on Python 3.14 + FastAPI in a uv monorepo workspace, while client interfaces are powered by Next.js 16 + React 19 + TypeScript 7 + Tailwind CSS 4 with a 3-theme universal design system and 100% offline self-contained typefaces.

---

## Technical Context

**Language/Version**:
- Backend & Workers: Python 3.14
- Frontend Applications: TypeScript 7 on Node.js 22 LTS (Next.js 16 / React 19)

**Primary Dependencies**:
- Backend: FastAPI 0.142, Pydantic 2.13, SQLAlchemy 2.1 (async with asyncpg), Uvicorn, WeasyPrint / python-docx (render engine), mcp-sdk
- Frontend: Next.js 16 (App Router), React 19, Tailwind CSS 4, `@resana/ui`, Lucide React
- Packaging: `uv` for Python monorepo workspace; `pnpm` for Node monorepo

**Storage**:
- PostgreSQL 18 (with Row-Level Security on `tenant_id`)
- Valkey 9 (Redis-compatible for caching, locks, and idempotency)
- MinIO / S3-compatible Object Storage (raw uploads, 30-day cached renders)
- Redpanda Kafka (internal `vitrin-int.tasks` / `vitrin-int.results` topics + transactional outbox)

**Testing**:
- Backend Unit & Property Tests: `pytest` + `pytest-asyncio` + `Hypothesis` (Coverage ≥ 85%, domain ≥ 95%)
- Backend Integration Tests: `Testcontainers` (PostgreSQL 18, Valkey 9, Redpanda Kafka)
- Contract Testing: `Schemathesis` (OpenAPI validation) + `oasdiff`
- Frontend Unit Tests: `Vitest` + `@testing-library/react` (Coverage ≥ 80%)
- E2E & Accessibility Tests: `Playwright` + `@axe-core/playwright` (WCAG 2.2 AA)
- Load Testing: `k6`
- AI Golden Evaluations: 400-résumé / 500-tailoring pair eval suite

**Target Platform**:
- Linux server (OCI containers, multi-arch amd64 + arm64)
- Kubernetes 1.37 under Pod Security Standards `restricted` mode
- Argo CD GitOps reconciliation via `resana-ai/gitops`
- Image signature validation via Kyverno and cosign

**Project Type**:
- Microservice Monorepo (Web App + Public SSR Showcase + REST/MCP API + Asynchronous Background Workers)

**Performance Goals**:
- Autosave JSON Patch round-trip p95 latency < 300 ms at 500 RPS
- Public showcase page SSR TTFB < 150 ms with CDN edge cache
- Document render export (PDF/DOCX) p95 duration < 3.0 seconds
- Upload-to-parsed fact display p95 duration < 60 seconds

**Constraints**:
- **Fact Lock**: Zero hallucinations. All AI operations are grounded in `confirmed` facts from the Fact Ledger; missing numbers prompt interactive user questions rather than guesses.
- **Typography & Localization**: Vazirmatn & IRANYekan for Persian RTL; Cube & Sora for Latin LTR. Full ZWNJ and bidi isolation. 100% offline assets (no Google Fonts or external CDNs).
- **Theming**: Mandatory 3 themes (`day`, `night`, `dark-blue`) with pre-hydration anti-FOUC script.
- **Privacy & Security**: Zero cross-product data leakage without explicit Grants. Public page conceals phone/national ID/birth date; email hidden behind PoW CAPTCHA. Full DSR purge in 72 hours.

**Scale/Scope**:
- 100k+ active job seekers; 5 interconnected applications/services in monorepo workspace.

---

## Constitution Check

*GATE: Evaluated against ratified Vitrin Constitution v2.0.0 and Engineering Handbook.*

| Principle / Gate | Status | Compliance Verification |
|---|---|---|
| **I. Fact Lock & Grounded Truth** | **PASS** | Two-tier validation gate (deterministic entity matcher + NLI entailment judge). Missing numbers trigger interactive user questions (`prompts/vitrin/rewrite`). Fallback to deterministic basic analysis if AI unavailable. |
| **II. User Sovereignty & Privacy** | **PASS** | Single-request 72-hour purge across Postgres, S3, Valkey. RLS on `tenant_id`. Public pages conceal contact PII behind PoW CAPTCHA. Third-party LinkedIn export ZIPs deleted within 24 hours. |
| **III. Persian Typography & Design** | **PASS** | Vazirmatn/IRANYekan typefaces, native RTL semantics, ZWNJ preservation, Jalali dates, and bidi isolation. 3 themes (`day`, `night`, `dark-blue`) with pre-hydration anti-FOUC script. ATS-compliant single-column templates. |
| **IV. Dual-Track Bilingual Integrity** | **PASS** | Single authoritative `resume.v1` document model maintaining synchronized Persian and English representations with translation review tags and 100% glossary consistency. |
| **V. Multi-Tier Quality Gates** | **PASS** | Full test matrix specified: unit (pytest/vitest), integration (Testcontainers), contract (Schemathesis), E2E/a11y (Playwright + axe-core), and 400-résumé AI golden evals. |
| **Engineering Handbook Alignment** | **PASS** | Backend is Python 3.14 + FastAPI 0.142; frontend is Next.js 16; `vitrin-render` is a module inside `vitrin-api`; signed multi-arch OCI images; Argo CD deployment. |

---

## Project Structure

### Documentation (this feature)

```text
specs/001-vitrin-mvp/
├── spec.md              # Feature specification
├── plan.md              # Implementation plan (this file)
├── research.md          # Phase 0 architecture research and decisions
├── data-model.md        # Phase 1 relational entities and state machines
├── quickstart.md        # Phase 1 local execution and validation guide
├── contracts/           # Phase 1 interface contracts
│   ├── openapi.yaml     # OpenAPI 3.1 contract for REST API
│   ├── resume.v1.schema.json # JSON Schema for resume.v1
│   └── mcp-tools.json   # MCP tools contract for /mcp
└── tasks.md             # Phase 2 task execution breakdown (generated via /speckit-tasks)
```

### Source Code (repository root)

```text
resana-pack/vitrin/
├── apps/
│   ├── api/                     # vitrin-api (Python 3.14 + FastAPI + vitrin-render)
│   │   ├── src/vitrin_api/
│   │   │   ├── api/v1/          # REST route handlers (/resumes, /facts, /imports, /ai, /pages)
│   │   │   ├── mcp/             # MCP server implementation on /mcp (Streamable HTTP)
│   │   │   ├── render/          # vitrin-render template engine (WeasyPrint / python-docx)
│   │   │   ├── services/        # Fact ledger, version manager, task coordinator
│   │   │   ├── db/              # SQLAlchemy models, sessions, RLS middleware
│   │   │   └── main.py          # FastAPI application entrypoint
│   │   ├── tests/
│   │   └── pyproject.toml
│   ├── import/                  # vitrin-import background worker (Python 3.14)
│   │   ├── src/vitrin_import/
│   │   │   ├── parsers/         # CV file parser, LinkedIn ZIP processor, GitHub inspector
│   │   │   └── worker.py        # Kafka consumer for vitrin-int.tasks
│   │   └── pyproject.toml
│   ├── ai/                      # vitrin-ai background worker (Python 3.14)
│   │   ├── src/vitrin_ai/
│   │   │   ├── fact_lock/       # Deterministic entity matcher & NLI entailment judge
│   │   │   ├── pipeline/        # Scoring, bullet rewrites, translation, tailoring
│   │   │   └── worker.py        # Kafka consumer for vitrin-int.tasks
│   │   └── pyproject.toml
│   ├── web/                     # vitrin-web (Next.js 16 - Resume & Page Editor)
│   │   ├── app/                 # App Router (editor, desk, analysis, settings)
│   │   ├── components/          # Block editor, preview, diff viewer, theme toggle
│   │   ├── public/fonts/        # Self-hosted IRANYekan, Cube, Vazirmatn fonts
│   │   ├── package.json
│   │   └── tailwind.config.ts
│   └── pages/                   # vitrin-pages (Next.js 16 - Public SSR Showcase)
│       ├── app/[username]/      # Public SSR profile with CDN caching & JSON-LD
│       ├── components/          # Showcase hero, portfolio, contact form with PoW CAPTCHA
│       ├── package.json
│       └── tailwind.config.ts
├── packages/
│   ├── py-common/               # Shared Python library (contracts, errors, outbox, ids)
│   │   ├── src/py_common/
│   │   └── pyproject.toml
│   └── ui/                      # Shared design system components & styles (@resana/ui)
├── deploy/                      # Kubernetes Helm charts (resana-service) & Dockerfiles
├── docs/                        # Architecture decision records & rules
├── prompts/                     # Versioned prompt registry (prompts/vitrin/*)
├── load/                        # k6 load testing scripts
├── docker-compose.yaml          # Local infra stack (Postgres, Valkey, Redpanda, MinIO)
└── pyproject.toml               # uv monorepo workspace configuration
```

---

## Complexity Tracking

> *No constitutional or handbook violations. Architecture is fully compliant.*

| Decision | Why Needed | Simpler Alternative Rejected Because |
|---|---|---|
| Dedicated `apps/pages` application | Isolate public SSR traffic, SEO caching headers, and strict public CSP | Single web app would inflate public bundle and leak authenticated editor state |
| Asynchronous Kafka workers (`vitrin-import`, `vitrin-ai`) | Compute-heavy file parsing and LLM inference would starve the HTTP event loop | In-process background tasks block API event loop and fail horizontal scale requirements |
| Embedded `vitrin-render` module in `apps/api` | Eliminates separate microservice deployment overhead while keeping template rendering localized | Standalone render service adds unnecessary network latency and container resource footprint |
