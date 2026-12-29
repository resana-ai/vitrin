# Vitrin (ویترین) Technical Research & Architecture Decisions

This document consolidates architectural investigations, technology selections, and trade-off analyses for `resana-ai/vitrin`. Where any requirement in `specs/spec.md` differs from `docs/rules/engineering-handbook.md`, the engineering handbook strictly prevails.

---

## 1. Backend Service Topology & Language Runtime

### Decision
Implement the entire backend in **Python 3.14** using **FastAPI 0.142**, **Pydantic 2.13**, and **SQLAlchemy 2.1 (async)** organized as a **uv monorepo workspace**. The topology consists of:
- `apps/api`: REST API (`/v1/*`), MCP host (`/mcp`), task coordinator, and the embedded `vitrin-render` module for PDF/DOCX templates.
- `apps/import`: Stateless asynchronous worker consuming from `vitrin-int.tasks` for CV parsing, LinkedIn data export ZIP processing, and GitHub repo analysis.
- `apps/ai`: Stateless asynchronous worker consuming from `vitrin-int.tasks` for ATS scoring, bullet rewriting, fa↔en translation, posting requirement matching, and cover letters under strict Fact-Lock constraints.
- `packages/py-common`: Shared domain primitives, SQLAlchemy base, RFC 9457 error helpers, outbox publisher, and event schemas.

### Rationale
- **Handbook Priority**: Engineering Handbook §3 and §6 mandate Python 3.14 + FastAPI for all backend services and workers across Resana. The earlier draft spec idea of writing `vitrin-api` or `vitrin-render` in Go is explicitly superseded by Handbook §4 and §6.
- **Embedded Render Engine**: Consolidating `vitrin-render` as a module inside `vitrin-api` eliminates an unnecessary microservice image, reduces cluster overhead, and leverages Python's rich document manipulation ecosystem (WeasyPrint / python-docx / documents service bridge) while sharing the same data models.
- **Worker Isolation**: Delegating compute-heavy operations (file parsing and LLM inference pipelines) to dedicated workers (`vitrin-import` and `vitrin-ai`) prevents event-loop starvation on the public HTTP API.

### Alternatives Considered
- *Separate Go Microservice for API / Render*: Rejected; Handbook §1 and §6 explicitly forbid non-Python backends in this tier to maintain uniform observability, packaging, and shared test infrastructure.
- *Celery with Redis Broker*: Rejected; Handbook §4 and §6.7 standardize on Kafka / Redpanda for asynchronous messaging and Valkey for caching and rate limiting.

---

## 2. Frontend Topology & Universal Design System

### Decision
Implement two dedicated Next.js 16 applications inside the monorepo:
1. `apps/web` (`vitrin-web`): Authenticated workspace for résumé editing, live template preview, three-column tailoring desk, suggestion diffs, and page customization.
2. `apps/pages` (`vitrin-pages`): Public-facing SSR application serving `vitrin.resana.ai/<username>` and custom domains with edge CDN caching, structured data (`ProfilePage`), and minimal resource footprint.

Both frontend applications utilize:
- **Framework & Libraries**: Next.js 16 (App Router, standalone output), React 19, TypeScript 7, Tailwind CSS 4, `@resana/ui`, and Lucide React.
- **Design Tokens**: Standardized CSS variables (`--bg-primary`, `--bg-card`, `--text-primary`, `--accent-primary`) supporting three themes: `day`, `night`, and `dark-blue`.
- **Anti-FOUC Script**: Pre-hydration inline script in `app/layout.tsx` enforcing user preferences from `localStorage` (`resana-theme`, `resana-locale`) and system media queries.
- **Typography & Localization**: 100% offline self-contained typefaces (`IRANYekan` and `Vazirmatn` for Persian RTL; `Cube` and `Sora` for Latin LTR). Zero dependencies on external Google Fonts or CDNs.

### Rationale
- **Handbook & Rules Compliance**: Enforces `docs/rules/theme-and-i18n.md` and `docs/rules/design-system-complete.md`.
- **SSR & SEO Isolation**: Keeping public showcases in `apps/pages` isolates public traffic, SSR caching rules, and strict CSP policies from the heavier interactive editor in `apps/web`.
- **Iran Network Resilience**: Self-hosted fonts and assets prevent asset-loading timeouts caused by domestic filtering or international CDN throttling.

### Alternatives Considered
- *Single Next.js App for Editor and Public Pages*: Rejected; mixing SSR edge-cached public pages with complex authenticated stateful editor bundles increases bundle size and complicates caching headers.

---

## 3. Data Persistence, Isolation & Private Messaging

### Decision
- **Database**: PostgreSQL 18 owned exclusively by `apps/api`. No direct database access is granted to `apps/import` or `apps/ai`.
- **Row-Level Security (RLS)**: Enforced on all tenant-facing tables (`resumes`, `resume_versions`, `facts`, `pages`, `tasks`) keyed on `tenant_id`.
- **Private Task Queues**: Asynchronous workloads flow through internal Kafka topic `vitrin-int.tasks` keyed by `owner_id` (ensuring in-order execution per user). Worker results are published to `vitrin-int.results` and ingested idempotently by `task_id` into `apps/api`.
- **Transactional Outbox**: All public domain events (`vitrin.resume.created`, `vitrin.resume.exported`, `vitrin.page.published`) are persisted in an `outbox` table during the primary database transaction and relayed asynchronously to Kafka using CloudEvents 1.0 JSON format.
- **Caching & Storage**: Valkey 9 for distributed locks, rate limiting, and 24-hour idempotency keys. MinIO / S3-compatible storage for raw upload files and 30-day cached PDF/DOCX exports.

### Rationale
- **Handbook §6.6 & §6.7 Compliance**: Enforces single database ownership, CloudEvents contract minimalism, and at-least-once outbox delivery with consumer idempotency tables.
- **Sequential User Processing**: Keying `vitrin-int.tasks` by `owner_id` prevents race conditions when a user simultaneously uploads multiple documents or applies batch suggestions.

### Alternatives Considered
- *Direct Database Access from Workers*: Rejected; violates microservice boundary principles and creates shared connection pool contention and migration lock risks.

---

## 4. Fact-Lock Architecture & AI Governance

### Decision
Implement the two-tier **Fact Lock** validation system:
1. **Tier 1 — Deterministic Validator**:
   - Entities in generated text (dates, company names, job titles, degrees, numbers, tool names) are extracted and compared against the user's `confirmed` Fact Ledger records.
   - Skill names are normalized and validated against the Resana standardized `skills` taxonomy.
   - Numbers and date ranges must match referenced facts exactly.
2. **Tier 2 — NLI Entailment Judge**:
   - Every sentence is matched to its declared `fact_refs`. A natural language entailment model verifies that the claim logically follows from the underlying facts.
   - If an assertion fails, the system executes one automated regeneration specifying the unsupported entity. If it fails a second time, the suggestion is marked `blocked`, excluded from export, and surfaced to the user with a clear disclaimer.
3. **Interactive Metric Prompting**:
   - If a bullet lacks measurable impact, the AI worker MUST generate a structured question prompt (`prompts/vitrin/rewrite`) rather than hallucinating metrics. Answers are saved as facts with `user_answer` provenance.
4. **Fallback & Degradation**:
   - When generative LLMs are unavailable, `apps/api` falls back to deterministic ATS heuristic scoring ("basic analysis"), preserves file parsing and export, and queues AI tasks with user notifications.

### Rationale
- **Constitution Principle I**: Fact Lock is the core trust mechanism of Vitrin. Fabricated numbers or experiences on a résumé damage candidate credibility and violate platform integrity.
- **Deterministic Precision**: Combining rule-based entity matching with NLI provides a bulletproof defense against generative hallucinations.

### Alternatives Considered
- *Unconstrained Prompt Instructions*: Rejected; prompt-only instructions without post-generation validation still suffer from 5–15% hallucination rates on metrics and dates.

---

## 5. Public Showcase Privacy & Abuse Prevention

### Decision
- **Minimal Default Exposure**: Public pages (`apps/pages`) default to displaying city only, hiding exact residential addresses, phone numbers, national IDs, and birth dates.
- **Contact Form Security**: Owner email addresses are never rendered in client HTML. Messages are sent via a contact form protected by a self-hosted Proof-of-Work (PoW) challenge and rate limiting (no external reCAPTCHA CDN dependencies). Messages are screened for phishing/spam and delivered to the user's internal Vitrin inbox.
- **Privacy-Preserving Analytics**: View counts avoid persistent cookies. Unique visits are estimated daily using HyperLogLog (HLL) seeded with an hourly rotating salt over IP and User-Agent, storing only aggregated referrer and country metrics in `PageStatDaily`.
- **Instant Takedown**: Page unpublishing or moderation suspension issues a `410 Gone` HTTP response and purges CDN cache in under 60 seconds.

### Rationale
- **Constitution Principle II & Handbook §17**: Protects job seekers against harassment, unwanted employer monitoring, spam scraping, and identity theft.
- **Domestic CDN Independence**: Relying on Google reCAPTCHA or Cloudflare Turnstile frequently fails inside Iran due to network censorship or SSL handshake disruptions. A self-hosted SHA-256 PoW challenge is 100% resilient.

---

## 6. Testing, Quality Gates & Deployment Matrix

### Decision
Adhere strictly to the Resana Engineering Handbook testing and quality matrix:
1. **Unit Testing**:
   - Backend: Python `pytest` + `pytest-asyncio` + `Hypothesis` with backend coverage ≥ 85% and domain logic coverage ≥ 95%.
   - Frontend: `Vitest` + `@testing-library/react` with component coverage ≥ 80%.
2. **Integration Testing**:
   - `Testcontainers` spinning up PostgreSQL 18, Valkey 9, and Redpanda Kafka for repository and worker integration tests.
3. **Contract Testing**:
   - `Schemathesis` validating OpenAPI contracts on `/v1/openapi.json`.
   - `oasdiff` in CI preventing breaking API changes.
4. **End-to-End & Accessibility**:
   - `Playwright` covering bilingual journeys across Chrome, Firefox, and mobile Safari emulation.
   - Automated `@axe-core/playwright` assertions enforcing WCAG 2.2 AA compliance on all routes in `day`, `night`, and `dark-blue` themes.
5. **Load Testing**:
   - `k6` executing load tests on autosave endpoints (target: p95 latency < 300 ms at 500 RPS) and public page SSR.
6. **AI Golden Evaluations**:
   - Automated eval test harness evaluating 400 golden résumés (200 fa, 200 en) and 500 tailoring pairs against zero-unsupported-claims gates before any prompt change in `prompts/vitrin/*` is deployed.
7. **Containerization & CI/CD**:
   - Multi-stage Dockerfiles executing as non-root user `appuser` (UID 10001) with read-only root filesystems.
   - Images signed with `cosign`, SBOM generated with Syft, and deployed via Argo CD tracking `resana-ai/gitops` with Kyverno policy admission verification.

---

## Summary of Decisions Matrix

| Area | Decision | Handbook / Rule Ref |
|---|---|---|
| **API Runtime** | Python 3.14 + FastAPI 0.142 | Handbook §3, §6 |
| **Worker Runtimes** | Python 3.14 + FastAPI (`vitrin-import`, `vitrin-ai`) | Handbook §3, §6 |
| **Render Engine** | Python module inside `vitrin-api` (`vitrin-render`) | Handbook §4 |
| **Frontend Apps** | Next.js 16 (`apps/web` and `apps/pages`) | Handbook §3, §7 |
| **Persistence** | PostgreSQL 18 with RLS on `tenant_id` | Handbook §6.6 |
| **Messaging** | Kafka / Redpanda (`vitrin-int.tasks`, `vitrin-int.results`, outbox) | Handbook §6.7 |
| **Cache & Locks** | Valkey 9 | Handbook §3, §6.5 |
| **Theming** | 3 themes: `day`, `night`, `dark-blue` with anti-FOUC script | `theme-and-i18n.md` |
| **Fonts** | Vazirmatn, IRANYekan, Cube, Sora (100% self-hosted) | `theme-and-i18n.md`, Handbook §8.2 |
| **AI Verification** | Two-tier Fact Lock (Deterministic + NLI entailment) | Constitution Principle I, Spec §7 |
| **Deployment** | Multi-arch signed OCI images via Argo CD + Kyverno | Handbook §1, §11, §12, §15 |
