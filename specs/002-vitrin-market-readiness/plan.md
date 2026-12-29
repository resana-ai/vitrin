# Implementation Plan: Vitrin Market Readiness & Full-Stack Convergence

**Branch**: `002-vitrin-market-readiness` | **Date**: 2026-10-15 | **Spec**: [specs/spec.md](../../specs/spec.md)
**Input**: Comprehensive Evaluation Audit of Vitrin MVP against `specs/spec.md`, `docs/rules/*`, and production standards.

---

## 1. Summary

Vitrin (ویترین) is the bilingual professional showcase and ATS-optimized résumé platform in the Resana Pack ecosystem. A thorough system evaluation revealed that while foundational data models, offline Persian/Latin typography, and unit tests are in place, the application is currently in an Alpha/Prototype state with critical blockers:
1. Client-side web applications (`vitrin-web` and `vitrin-pages`) are largely disconnected from backend APIs, relying on hardcoded mock states, demo endpoints, and in-memory fake tokens.
2. Next.js configurations lack API proxy rewrites, causing relative API calls from browsers to fail with 404s.
3. Resana Core platform microservices (`identity`, `billing`, `documents`, `integrations`, `files`, `comms`) have zero operational clients; authentication is hardcoded to fixed test UUIDs.
4. Kafka workers for `vitrin-ai` and `vitrin-import` have idle sleep loops rather than active event consumption.
5. A fatal runtime `TypeError` in `POST /v1/ai/rewrite` breaks bullet rewriting in production.
6. Database migrations do not execute automatically on container startup.

This plan details the systematic engineering roadmap to resolve all architectural, functional, and connectivity gaps, transforming Vitrin from a prototype into a production-ready, market-ready product.

---

## 2. Technical Context

**Backend & Workers**:
- Python 3.14 + FastAPI 0.142 + Pydantic v2 + SQLAlchemy 2.1 (AsyncPG)
- uv monorepo workspace (`apps/api`, `apps/ai`, `apps/import`, `packages/py-common`)
- Background Queue: Redpanda Kafka (`vitrin-int.tasks`, `vitrin-int.results`, `outbox_events`)
- Caching & Locks: Valkey 9
- AI Models: Google GenAI (`gemini-3.8-flash`) + Fact-Lock 2-Tier Hallucination Guard

**Frontend Applications**:
- Next.js 16 (App Router, Standalone) + React 19 + TypeScript 7 + Tailwind CSS 4
- pnpm workspace (`apps/web`, `apps/pages`)
- Design System: Universal 3-Theme (`day`, `night`, `dark-blue`), anti-FOUC inline hydration script
- Fonts: 100% offline self-hosted fonts (`IRANYekan`, `Cube`, `Vazirmatn`, `Sora`)

**Platform Integrations (Resana Core)**:
- `identity`: OIDC JWT Bearer token validation with Tenant RLS (`X-Tenant-ID`, `X-User-ID`)
- `billing`: Entitlements check (`GET /platform/v1/entitlements`) and usage metering (`POST /platform/v1/usage`)
- `files`: S3-compatible file storage with pre-signed URLs
- `comms`: Transactional notifications (`POST /platform/v1/notifications`)
- `documents`: Document parsing and server-side PDF/DOCX rendering fallback

---

## 3. Architecture & Remediation Strategy

```mermaid
flowchart TD
  subgraph Frontend["Frontend Tier (Next.js 16)"]
    WEB["vitrin-web (Port 3000)<br/>Autosave · Editor · Tailoring · Imports"]
    PAGES["vitrin-pages (Port 3001)<br/>Public Showcase · PoW Contact Form"]
  end

  subgraph Gateway["Next.js Proxy / Rewrites"]
    RW["/v1/* ──> API_INTERNAL_URL"]
  end

  subgraph API["Core API Tier (FastAPI)"]
    V_API["vitrin-api (Port 8000)<br/>REST · MCP Host · Outbox Producer"]
    MIG["Startup Auto-Migrate<br/>alembic upgrade head"]
    AUTH["OIDC Auth Middleware<br/>JWT Claims + Tenant RLS"]
  end

  subgraph AsyncQueue["Event-Driven Worker Tier"]
    KF["Redpanda Kafka<br/>vitrin-int.tasks · vitrin-int.results"]
    W_AI["vitrin-ai Worker<br/>Fact-Lock · GenAI · Translation"]
    W_IMP["vitrin-import Worker<br/>CV · LinkedIn · GitHub Parsers"]
    OUTBOX["Outbox Forwarder<br/>Polls outbox_events ──> Kafka"]
  end

  subgraph Storage["Persistence Tier"]
    PG[("PostgreSQL 18<br/>RLS Enabled")]
    VK[("Valkey 9<br/>Idempotency · Locks")]
    S3[("S3 / MinIO<br/>Storage")]
  end

  WEB & PAGES --> RW --> V_API
  V_API --> PG & VK
  V_API --> OUTBOX --> KF
  KF --> W_AI & W_IMP
  W_AI & W_IMP --> KF
  W_IMP --> S3
```

### Remediation Pillars

1. **Pillar 1: System Stability & Runtime Integrity**
   - Correct the async/sync mismatch in `apps/api/src/vitrin_api/api/v1/ai.py` (`BulletRewriter.rewrite`).
   - Add automated migration execution during application startup in `apps/api/src/vitrin_api/main.py`.
   - Implement RFC 6902 JSON Patch parsing in `/v1/resumes/{id}` with bidirectional support for patch operations and complete document updates.

2. **Pillar 2: Full-Stack Connectivity & Route Normalization**
   - Add `rewrites()` in both `apps/web/next.config.ts` and `apps/pages/next.config.ts` forwarding `/v1/:path*` to `API_INTERNAL_URL` (`http://api:8000` in Docker, `http://localhost:8000` in local dev).
   - Eliminate hardcoded `http://localhost:8000` URLs across all web components, replacing them with dynamic relative paths.
   - Wire `apps/pages/app/[username]/page.tsx` to query `GET /v1/public/pages/{username}`.
   - Wire `apps/web/app/editor/page.tsx` to dynamically load resume records by ID.
   - Wire `apps/web/app/page-builder/page.tsx` to create real backend share links via `POST /v1/share-links` and save page settings via `PUT /v1/pages`.
   - Wire `apps/web/app/import/page.tsx` to handle real file uploads sending multipart data to `POST /v1/imports`.
   - Wire `apps/web/app/tailor/` to invoke real tailoring pipelines `/v1/ai/tailor` and `/v1/cover-letters`.

3. **Pillar 3: Active Asynchronous Worker Pipeline**
   - Implement real Kafka consumer loops in `vitrin-ai` and `vitrin-import` workers using `aiokafka`.
   - Implement background Transactional Outbox forwarder in `vitrin-api` to publish `outbox_events` to Kafka.
   - Implement `GET /v1/tasks/{id}` endpoint with Server-Sent Events (SSE) support for real-time progress updates.
   - Provide synchronous fallback execution when Kafka is offline for resilient local development.

4. **Pillar 4: Platform Microservice Adapters (Resana Core)**
   - Implement `PlatformAuthMiddleware` in `py_common`: verifies JWT signatures from Resana `identity`, extracts `tenant_id` and `user_id`, and sets RLS context.
   - Implement `BillingClient`: checks quota entitlements (`GET /platform/v1/entitlements`) and records consumption (`POST /platform/v1/usage`).
   - Implement `CommsClient`: dispatches notifications for contact form submissions and import completions.
   - Implement `FilesClient`: manages pre-signed upload and download URLs.

5. **Pillar 5: AI Quality & LLM Translation**
   - Upgrade `BilingualTranslator` to utilize Gemini GenAI with glossary preservation rules, providing natural, idiomatically accurate translations instead of raw keyword substitutions.
   - Expand golden evaluation test suite with comprehensive bilingual resume samples.

---

## 4. Phased Implementation Milestones

- **Phase 1: Foundation, Runtime Bug Fixes & DB Automation** (API fixes, auto-migrations, JSON Patch support)
- **Phase 2: Next.js Proxy & Frontend Connectivity** (Rewrites, dynamic data fetching, eliminate mock states)
- **Phase 3: Resana Core Platform Adapters & Auth** (JWT auth, billing client, comms, files)
- **Phase 4: Asynchronous Kafka Pipeline & Workers** (Active consumers, outbox publisher, task status SSE)
- **Phase 5: Enhanced AI Translation & Golden Evaluation** (GenAI translator, Fact-Lock tests)
- **Phase 6: Verification, End-to-End Testing & Release Packaging** (Route tests, Playwright journeys, k6 validation)
