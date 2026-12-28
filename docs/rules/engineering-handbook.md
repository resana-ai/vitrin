# Resana Engineering Handbook

<p align="center">
  <img src="../brand/logo/resana-mark-animated.svg" width="96" alt="Resana AI">
</p>

<h1 align="center">Resana Engineering Standard</h1>

<p align="center">
  <b>Resana Engineering Handbook</b><br>
  How every <a href="https://github.com/resana-ai">github.com/resana-ai</a> repository is built, tested, documented, packaged, and released
</p>

<p align="center">
  <i>AI-Powered Careers. Smarter Hiring. Built on Kubernetes, Powered by AI, Composable by Design.</i>
</p>

<p align="center">
  <img alt="Python" src="https://img.shields.io/badge/Python-3.14-FF9A4D?style=flat-square&logo=python&logoColor=white&labelColor=0B1020">
  <img alt="FastAPI" src="https://img.shields.io/badge/FastAPI-0.142-38BDF8?style=flat-square&logo=fastapi&logoColor=white&labelColor=0B1020">
  <img alt="Next.js" src="https://img.shields.io/badge/Next.js-16-8B5CF6?style=flat-square&logo=nextdotjs&logoColor=white&labelColor=0B1020">
  <img alt="React" src="https://img.shields.io/badge/React-19-38BDF8?style=flat-square&logo=react&logoColor=white&labelColor=0B1020">
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-7-8B5CF6?style=flat-square&logo=typescript&logoColor=white&labelColor=0B1020">
  <img alt="Tailwind CSS" src="https://img.shields.io/badge/Tailwind_CSS-4-38BDF8?style=flat-square&logo=tailwindcss&logoColor=white&labelColor=0B1020">
  <br>
  <img alt="Kubernetes" src="https://img.shields.io/badge/Kubernetes-1.37-38BDF8?style=flat-square&logo=kubernetes&logoColor=white&labelColor=0B1020">
  <img alt="Helm" src="https://img.shields.io/badge/Helm-4-8B5CF6?style=flat-square&logo=helm&logoColor=white&labelColor=0B1020">
  <img alt="Argo CD" src="https://img.shields.io/badge/Argo_CD-3.5-FF5C47?style=flat-square&logo=argo&logoColor=white&labelColor=0B1020">
  <img alt="OpenTofu" src="https://img.shields.io/badge/OpenTofu-1.13-FF9A4D?style=flat-square&logo=opentofu&logoColor=white&labelColor=0B1020">
  <img alt="Terraform" src="https://img.shields.io/badge/Terraform-1.16-8B5CF6?style=flat-square&logo=terraform&logoColor=white&labelColor=0B1020">
  <img alt="Ansible" src="https://img.shields.io/badge/Ansible-2.21-FF5C47?style=flat-square&logo=ansible&logoColor=white&labelColor=0B1020">
  <br>
  <img alt="Docker" src="https://img.shields.io/badge/Docker-OCI-38BDF8?style=flat-square&logo=docker&logoColor=white&labelColor=0B1020">
  <img alt="GitHub Actions" src="https://img.shields.io/badge/GitHub_Actions-CI%2FCD-FF9A4D?style=flat-square&logo=githubactions&logoColor=white&labelColor=0B1020">
  <img alt="GHCR" src="https://img.shields.io/badge/GHCR-ghcr.io%2Fresana--ai-8B5CF6?style=flat-square&logo=github&logoColor=white&labelColor=0B1020">
  <img alt="PostgreSQL" src="https://img.shields.io/badge/PostgreSQL-18-38BDF8?style=flat-square&logo=postgresql&logoColor=white&labelColor=0B1020">
  <img alt="OpenTelemetry" src="https://img.shields.io/badge/OpenTelemetry-OTLP-FF9A4D?style=flat-square&logo=opentelemetry&logoColor=white&labelColor=0B1020">
  <img alt="pytest" src="https://img.shields.io/badge/tested_with-pytest_%C2%B7_Vitest_%C2%B7_Playwright-FF5C47?style=flat-square&logo=pytest&logoColor=white&labelColor=0B1020">
</p>

> This document is the **engineering contract for all Resana repositories**: Resana Core (`resana-backend` and `resana-frontend`) and all 17 products.
> The product architecture of each project is covered in the [`docs/`](README.md) documents; this document specifies **the tools, structure, tests, infrastructure, and documentation with which that architecture is implemented**.
> Versions were checked on **October 2, 2026 (1405-07-10)** from each tool's official source.
> **This document takes precedence over the "Language" column in the service tables of the product documents:** the backend of all services is Python 3.14 + FastAPI (→ [6](#6-backend--python-314-and-fastapi)).

---

## Table of Contents

1. [The Golden Rule](#1-the-golden-rule)
2. [GitHub Organization and Repositories](#2-github-organization-and-repositories)
3. [Stack and Versions](#3-stack-and-versions)
4. [Reference Architecture](#4-reference-architecture)
5. [Repository Structure for Each Project](#5-repository-structure-for-each-project)
6. [Backend: Python 3.14 and FastAPI](#6-backend--python-314-and-fastapi)
7. [Frontend: Next.js 16](#7-frontend--nextjs-16)
8. [Design: Palette, Typography, Icons, and Motion](#8-design-palette-typography-icons-and-motion)
9. [Tests](#9-tests)
10. [Docker and Local Development](#10-docker-and-local-development)
11. [Kubernetes and Helm](#11-kubernetes-and-helm)
12. [GitOps with Argo CD and Progressive Delivery](#12-gitops-with-argo-cd-and-progressive-delivery)
13. [OpenTofu / Terraform](#13-opentofu--terraform)
14. [Ansible](#14-ansible)
15. [CI/CD with GitHub Actions and Publishing to GHCR](#15-cicd-with-github-actions-and-publishing-to-ghcr)
16. [Observability and SLO](#16-observability-and-slo)
17. [Security and Supply Chain](#17-security-and-supply-chain)
18. [Data, Migration, Backup, and Recovery](#18-data-migration-backup-and-recovery)
19. [Documentation for Each Repository: README, Badges, Screenshots, GIFs, and Diagrams](#19-documentation-for-each-repository)
20. [Project Matrix](#20-project-matrix)
21. [Iran Restrictions and Solutions](#21-iran-restrictions-and-solutions)
22. [Definition of Done](#22-definition-of-done)

---

## 1. The Golden Rule

**Each project is one repository named after the project** (`github.com/resana-ai/tavan`), and each has the following **complete and tested**:

| # | Must Have | With What |
|---|---|---|
| 1 | Beautiful, fast, RTL, and accessible frontend | Next.js 16 · React 19 · TypeScript 7 · Tailwind CSS 4 · `@resana/ui` |
| 2 | Backend and workers | Python 3.14 · FastAPI 0.142 · Pydantic 2.13 · SQLAlchemy 2.1 · uv |
| 3 | Tests at all layers | unit · integration (Testcontainers) · contract (Schemathesis) · e2e (Playwright) · load (k6) · accessibility (axe) · Eval for AI |
| 4 | Docker | Multi-stage Dockerfile, non-root, multi-arch (amd64 + arm64); `compose.yaml` for full local run |
| 5 | Kubernetes | Helm chart on shared library `resana-service`, deployed with Argo CD |
| 6 | IaC | OpenTofu/Terraform for cloud resources, Ansible for machines, all in `resana-ai/infra` with tests |
| 7 | CI/CD | GitHub Actions: lint, test, scan, build; **a release stage that publishes signed images and Helm charts to GHCR**; promotion via PR to `resana-ai/gitops` |
| 8 | Observability | OpenTelemetry, JSON logs, dashboards, and SLOs |
| 9 | Security | Code, dependency, image, and IaC scanning; SBOM; cosign signing; provenance |
| 10 | Documentation | Complete README with badges, demo screenshots (light/dark), demo GIF, architecture diagram generated in CI with the Python `diagrams` library, using Resana icons, palette, and design |

Three rules with no exceptions:

1. **No merge without green CI.**
2. **Only signed images from GHCR run in the cluster** (Kyverno verifies the signature).
3. **No release without up-to-date documentation and screenshots** (the docs workflow is part of the release).

---

## 2. GitHub Organization and Repositories

### 2.1 Organization Profile

| Field | Value |
|---|---|
| Name | **Resana AI** |
| Handle | [`resana-ai`](https://github.com/resana-ai) |
| Description | `AI-Powered Careers. Smarter Hiring. Built on Kubernetes, Powered by AI, Composable by Design.` |
| Website | `https://resana.ai` (verified organization domain) |
| Avatar | `brand/png/resana-icon-1024.png` |
| Profile README | `resana-ai/.github` ← `profile/README.md` (→ [2.6](#26-organization-profile-readme)) |
| Pinned repositories | `resana-frontend` · `resana-backend` · `kadr` · `jaryan` · `tavan` · `sohbat` |
| Packages | All images and charts on `ghcr.io/resana-ai/...`; `@resana/ui` on GitHub Packages (npm) |

### 2.2 Naming and Repository List

**Rule:** The repository name **is the project name**; lowercase, without prefix or suffix: `resana-ai/tavan`, `resana-ai/kadr`. Only Core has two repositories named `resana-backend` and `resana-frontend`.

| | Repository | Side | About (English text on the repo page) | Domain |
|---|---|---|---|---|
| <img src="../brand/logo/resana-icon.svg" width="22"> | [`resana-backend`](https://github.com/resana-ai/resana-backend) | Core | Resana Core API — identity, billing, consent, comms, AI gateway, agents and the job marketplace. FastAPI modular monolith. | `api.resana.ai` |
| <img src="../brand/logo/resana-icon.svg" width="22"> | [`resana-frontend`](https://github.com/resana-ai/resana-frontend) | Core | Resana web app for job seekers and employers. Next.js, RTL-first, Telegram & Bale Mini Apps. | `resana.ai` · `business.resana.ai` |
| <img src="../brand/products/jaryan/jaryan-icon.svg" width="22"> | [`jaryan`](https://github.com/resana-ai/jaryan) | Job Seeker | Every job in Iran in one place — lawful aggregation, dedup, alerts and an application tracker. | `jaryan.resana.ai` |
| <img src="../brand/products/vitrin/vitrin-icon.svg" width="22"> | [`vitrin`](https://github.com/resana-ai/vitrin) | Job Seeker | CV builder and professional page — fact-locked AI tailoring, ATS-friendly PDF, Persian & English. | `vitrin.resana.ai` |
| <img src="../brand/products/separ/separ-icon.svg" width="22"> | [`separ`](https://github.com/resana-ai/separ) | Job Seeker | Offers, employment contracts and labor rights — contract review, calculators and verified lawyers. | `separ.resana.ai` |
| <img src="../brand/products/jooya/jooya-icon.svg" width="22"> | [`jooya`](https://github.com/resana-ai/jooya) | Job Seeker | Your AI job-hunting agent — finds, prepares and applies, always with your approval. | `jooya.resana.ai` |
| <img src="../brand/products/masir/masir-icon.svg" width="22"> | [`masir`](https://github.com/resana-ai/masir) | Job Seeker | Career path planner — target role, skill gaps and a weekly roadmap. | `masir.resana.ai` |
| <img src="../brand/products/tajrobe/tajrobe-icon.svg" width="22"> | [`tajrobe`](https://github.com/resana-ai/tajrobe) | Job Seeker | Sessions with mentors — paid and free, with marketplace payouts. | `tajrobe.resana.ai` |
| <img src="../brand/products/kadr/kadr-icon.svg" width="22"> | [`kadr`](https://github.com/resana-ai/kadr) | Employer | ATS for hiring teams — multi-channel posting, pipeline, evidence-based screening, interviews, offers. | `kadr.resana.ai` |
| <img src="../brand/products/niroo/niroo-icon.svg" width="22"> | [`niroo`](https://github.com/resana-ai/niroo) | Employer | AI recruiter for small businesses — from a need to a shortlist, in chat. | `niroo.resana.ai` |
| <img src="../brand/products/fori/fori-icon.svg" width="22"> | [`fori`](https://github.com/resana-ai/fori) | Employer | High-volume frontline hiring — chat/SMS apply, instant screening, self-scheduling across branches. | `fori.resana.ai` |
| <img src="../brand/products/moaref/moaref-icon.svg" width="22"> | [`moaref`](https://github.com/resana-ai/moaref) | Employer | Employee referrals that work with any ATS — share links, tracking and rewards. | `moaref.resana.ai` |
| <img src="../brand/products/pazira/pazira-icon.svg" width="22"> | [`pazira`](https://github.com/resana-ai/pazira) | Employer | Onboarding and employment contracts — e-sign, documents, checklists, the first 90 days. | `pazira.resana.ai` |
| <img src="../brand/products/ahanroba/ahanroba-icon.svg" width="22"> | [`ahanroba`](https://github.com/resana-ai/ahanroba) | Employer | Sourcing and talent CRM — pools, consented outreach and a sourcing agent. | `ahanroba.resana.ai` |
| <img src="../brand/products/shafaf/shafaf-icon.svg" width="22"> | [`shafaf`](https://github.com/resana-ai/shafaf) | Shared | Salaries and companies, transparently — salary data, reviews and benchmarks with k-anonymity. | `shafaf.resana.ai` |
| <img src="../brand/products/tavan/tavan-icon.svg" width="22"> | [`tavan`](https://github.com/resana-ai/tavan) | Shared | Skill tests and verifiable badges — practice, employer assessments, secure coding sandbox. | `tavan.resana.ai` |
| <img src="../brand/products/tik/tik-icon.svg" width="22"> | [`tik`](https://github.com/resana-ai/tik) | Shared | Identity, education and employment verification with references — consent first. | `tik.resana.ai` |
| <img src="../brand/products/sohbat/sohbat-icon.svg" width="22"> | [`sohbat`](https://github.com/resana-ai/sohbat) | Shared | AI interviews — practice, structured first-round interviews and an interview copilot. | `sohbat.resana.ai` |
| <img src="../brand/products/vaght/vaght-icon.svg" width="22"> | [`vaght`](https://github.com/resana-ai/vaght) | Shared | Scheduling built for Iran — booking pages, panels, round-robin, Jalali calendar, sudden closures. | `vaght.resana.ai` |

**Topics for each repo:** `resana` plus one of `talent`/`hire`/`shared`/`core`, in addition to `fastapi` · `nextjs` · `kubernetes` · `helm` and the product domain (e.g., `ats`, `scheduling`, `assessments`).

### 2.3 Platform Repositories

| Repository | What It Is | Output |
|---|---|---|
| [`.github`](https://github.com/resana-ai/.github) | Organization profile, default community files (`CONTRIBUTING`, `SECURITY`, `CODE_OF_CONDUCT`, `SUPPORT`), issue and PR templates, **reusable workflows** (`workflow_call`) | All repositories inherit from it |
| [`resana`](https://github.com/resana-ai/resana) | This architecture and brand documentation (`docs/`, `brand/`) | Source of icons and palette for all repositories |
| [`resana-ui`](https://github.com/resana-ai/resana-ui) | Design system `@resana/ui`: tokens, components, icons, Storybook | `npm.pkg.github.com/@resana/ui` + Storybook on GitHub Pages |
| [`helm-charts`](https://github.com/resana-ai/helm-charts) | Shared library chart `resana-service` and chart testing tools | `oci://ghcr.io/resana-ai/charts/resana-service` |
| [`gitops`](https://github.com/resana-ai/gitops) | Desired state of all environments for Argo CD (chart version and values for each product) | Argo CD only reads from this repository |
| [`infra`](https://github.com/resana-ai/infra) | OpenTofu/Terraform modules and Ansible roles for networking, machines, clusters, and storage | State in internal S3 |
| [`product-template`](https://github.com/resana-ai/product-template) | **Template repository** for a new project: FastAPI + Next.js + Docker + Helm + CI/CD + docs | "Use this template" |

```mermaid
flowchart LR
  T["product-template"] -->|"Use this template"| P["resana-ai/&lt;product&gt;"]
  G[".github<br/>reusable workflows"] -->|"workflow_call"| P
  U["resana-ui<br/>@resana/ui"] -->|"npm dependency"| P
  H["helm-charts<br/>resana-service"] -->|"chart dependency"| P
  P -->|"images + chart"| R[("GHCR<br/>ghcr.io/resana-ai")]
  P -->|"version bump PR"| O["gitops"]
  O --> A["Argo CD"]
  R --> A
  I["infra<br/>OpenTofu + Ansible"] --> K["Kubernetes clusters"]
  A --> K
```

### 2.4 Mandatory Settings for Each Repository

Settings are enforced with **Repository rulesets** at the organization level so no repository is left out:

| Area | Setting |
|---|---|
| Branch | Default branch `main`; merge only via PR; **squash merge** with Conventional Commit title; linear history; force-push and deletion of `main` prohibited; automatic branch deletion after merge |
| Review | Minimum 1 approval (2 approvals for `deploy/`, `infra`, and `gitops`), `CODEOWNERS` approval, approval dismissed on new push |
| Required Checks | `ci / api` · `ci / web` · `ci / e2e` · `ci / images` · `ci / chart` · `docs / check` |
| Security | Secret scanning + **push protection**; Dependabot alerts; CodeQL (default setup); private vulnerability reporting; Renovate for updates |
| Actions | Default `GITHUB_TOKEN` read-only; only organization-allowed actions; **pinned by SHA** (Renovate updates them); OIDC instead of long-lived secrets |
| Environments | `staging` (automatic) and `production` (2-person team approval + 10-minute wait timer); environment secrets only in that environment |
| Packages | Images and charts linked to the repo (`org.opencontainers.image.source`); untagged versions older than 30 days are deleted |
| Appearance | Social preview image 1280×640 with product icon and palette; About + Topics + Website filled |

### 2.5 Mandatory Files for Each Repository

```text
README.md                  # → Section 19
CHANGELOG.md               # generated by release-please
LICENSE                    # Proprietary © Resana AI (or Apache-2.0 for resana-ui and helm-charts)
CODEOWNERS
.github/
  workflows/               # ci.yml · release.yml · docs.yml · security.yml (→ Section 15)
  pull_request_template.md
  ISSUE_TEMPLATE/          # bug.yml · feature.yml (issue forms, bilingual)
renovate.json
release-please-config.json · .release-please-manifest.json
.pre-commit-config.yaml
.editorconfig · .gitattributes · .dockerignore
Makefile                   # make dev · make test · make e2e · make docs · make diagrams
compose.yaml
docs/                      # adr/ · runbooks/ · diagrams/ · media/ · threat-model.md
```

`SECURITY.md`, `CONTRIBUTING.md`, and `CODE_OF_CONDUCT.md` are inherited from `resana-ai/.github` and are not repeated in repositories.

### 2.6 Organization Profile README

File `resana-ai/.github/profile/README.md`:

```markdown
<p align="center">
  <img src="https://raw.githubusercontent.com/resana-ai/resana/main/brand/logo/resana-logo.svg" height="64" alt="resana.ai">
</p>
<p align="center"><b>AI-Powered Careers. Smarter Hiring.</b><br>
Built on Kubernetes, Powered by AI, Composable by Design.</p>
<p align="center">Resana connects talent to opportunity.</p>

| Talent | Hire | Shared |
|---|---|---|
| [Jaryan](https://github.com/resana-ai/jaryan) — every job, one place | [Kadr](https://github.com/resana-ai/kadr) — ATS for teams | [Shafaf](https://github.com/resana-ai/shafaf) — salaries & companies |
| [Vitrin](https://github.com/resana-ai/vitrin) — CV & profile | [Niroo](https://github.com/resana-ai/niroo) — AI recruiter for SMBs | [Tavan](https://github.com/resana-ai/tavan) — skill tests & badges |
| [Separ](https://github.com/resana-ai/separ) — offers & rights | [Fori](https://github.com/resana-ai/fori) — frontline hiring | [Tik](https://github.com/resana-ai/tik) — verification |
| [Jooya](https://github.com/resana-ai/jooya) — AI job agent | [Moaref](https://github.com/resana-ai/moaref) — referrals | [Sohbat](https://github.com/resana-ai/sohbat) — AI interviews |
| [Masir](https://github.com/resana-ai/masir) — career path | [Pazira](https://github.com/resana-ai/pazira) — onboarding | [Vaght](https://github.com/resana-ai/vaght) — scheduling |
| [Tajrobe](https://github.com/resana-ai/tajrobe) — mentorship | [Ahanroba](https://github.com/resana-ai/ahanroba) — sourcing CRM | |

**Core:** [resana-backend](https://github.com/resana-ai/resana-backend) · [resana-frontend](https://github.com/resana-ai/resana-frontend)
**Platform:** [resana-ui](https://github.com/resana-ai/resana-ui) · [helm-charts](https://github.com/resana-ai/helm-charts) · [gitops](https://github.com/resana-ai/gitops) · [infra](https://github.com/resana-ai/infra)
```

---

## 3. Stack and Versions

**Policy:** Always the **latest stable version**. Renovate opens update PRs weekly; patches and minors with green CI are auto-merged; majors require a short ADR and full testing. Pre-release versions (alpha/beta/rc) are prohibited on `main`.

| Layer | Choice | Base Version (2026-10-02) |
|---|---|---|
| Backend language | **Python** | **3.14** (3.14.8) |
| API framework | **FastAPI** · Pydantic · pydantic-settings | 0.142 · 2.13 · 2.15 |
| Python data | SQLAlchemy (async) · Alembic · asyncpg · psycopg | 2.1 · 1.20 · 0.31 · 3.3 |
| ASGI server | Uvicorn (from `fastapi[standard]`) | 0.54 |
| Messaging and workflow | aiokafka · Temporal Python SDK | 0.14 · 1.34 |
| Base libraries | HTTPX · structlog · PyJWT · redis-py · MCP Python SDK | 0.28 · 26.1 · 2.15 · 8.1 · 2.2 |
| Python tooling | **uv** · Ruff · mypy | 0.12 · 0.16 · 2.4 |
| Python testing | pytest · pytest-cov · Hypothesis · polyfactory · respx · Testcontainers · Schemathesis | 9.1 · 7.1 · 6.168 · 3.3 · 0.23 · 4.15 · 4.29 |
| Frontend runtime | **Node.js LTS** · pnpm | 24 · 12 |
| Frontend framework | **Next.js** · React · TypeScript | 16.3 · 19.3 · 7.0 |
| UI | Tailwind CSS · Radix UI · class-variance-authority · Motion · lucide-react | 4.3 · 1.6 · 0.7 · 13 · 1.x |
| Frontend data and forms | next-intl · TanStack Query · Zod · React Hook Form · openapi-typescript · openapi-fetch | 4.14 · 5 · 4 · 7 · 7 · 0.17 |
| Frontend testing | Vitest · Testing Library · **Playwright** · @axe-core/playwright · Storybook · Lighthouse CI | 5 · 16 · 1.63 · 4.13 · 10 · 0.15 |
| Frontend quality | ESLint · eslint-config-next · Prettier | 10 · 16.3 · 3.9 |
| Data | PostgreSQL + CloudNativePG · Valkey (or Redis) · Kafka (KRaft) · OpenSearch · Qdrant · ClickHouse · S3/MinIO | 18 + 1.30 · 9.1 (8.10) · 4.x · stable · stable · stable · stable |
| Cluster | **Kubernetes** · **Helm** · Argo CD · Argo Rollouts | 1.37 · 4.3 · 3.5 · 1.10 |
| Cluster add-ons | Envoy Gateway · cert-manager · External Secrets · KEDA · Kyverno · OpenTelemetry Collector | 1.9 · 1.21 · chart 2.11 · 2.21 · 1.19 · 0.162 |
| IaC | **OpenTofu** (default) / **Terraform** · **ansible-core** · ansible-lint · Molecule | 1.13 / 1.16 · 2.21 · 26 · 26 |
| Supply chain | Trivy · Syft · cosign | 0.75 · 1.54 · 3.1 |
| CI | GitHub Actions: `checkout@v7` · `setup-uv@v10` · `setup-node@v7` · `pnpm/action-setup@v6` · `docker/build-push-action@v7` · `docker/metadata-action@v6` · `release-please-action@v5` · `attest-build-provenance@v4` · `cosign-installer@v4` | — |

---

## 4. Reference Architecture

```mermaid
flowchart TB
  subgraph CL["Clients"]
    U["Job seekers & employers<br/>web · mobile web"]
    B["Telegram · Bale<br/>bots & Mini Apps"]
  end
  GW["Envoy Gateway (Gateway API)<br/>TLS · routing · rate limits"]
  subgraph CORE["Resana Core"]
    FE["resana-frontend<br/>Next.js 16"]
    BE["resana-backend<br/>FastAPI · Python 3.14"]
  end
  subgraph PR["Each product (17×): its own repo, namespace, database"]
    W["web<br/>Next.js 16"]
    A["api<br/>FastAPI"]
    WK["workers<br/>Python"]
  end
  subgraph DATA["Data (one database per product, never shared)"]
    PG[("PostgreSQL 18")]
    KV[("Valkey")]
    KF[["Kafka · CloudEvents"]]
    OS[("OpenSearch · Qdrant · ClickHouse · S3")]
  end
  OBS["OpenTelemetry → Prometheus · Loki · Tempo · Grafana"]
  U --> GW
  B --> GW
  GW --> FE --> BE
  GW --> W --> A
  A -->|"OIDC · /platform/v1 · MCP"| BE
  A --> PG
  A --> KV
  A -->|"outbox"| KF --> WK
  BE --> KF
  WK --> OS
  A -.-> OBS
  WK -.-> OBS
```

**Mapping of service types in product docs to implementation:**

| Type in Service Table | Implementation | Image | Helm Component |
|---|---|---|---|
| `web` | Next.js 16 app in `apps/<name>` | `ghcr.io/resana-ai/<repo>/<name>` | `Deployment` + `HTTPRoute` |
| `api` | FastAPI app in `apps/<name>` | `ghcr.io/resana-ai/<repo>/<name>` | `Deployment` + `HPA` + `HTTPRoute` |
| `worker` | Python package (Kafka consumer, Temporal worker, or work loop) | `ghcr.io/resana-ai/<repo>/<name>` | `Deployment` + `ScaledObject` (KEDA) |
| `module ← <service>` | Module within the same service package; no separate image | — | — |
| `infra` (e.g., `sohbat-media`) | Helm dependency from official chart (e.g., LiveKit) | Official image, mirrored in Harbor | dependency in `Chart.yaml` |
| Bot (`jaryan-bot`, `fori-bot`) | FastAPI app for Telegram and Bale webhook | Same as `api` | `Deployment` in out-of-country region (→ [21](#21-iran-restrictions-and-solutions)) |
| Browser extension (`jaryan-extension`) | TypeScript app with WXT | ZIP attached to GitHub Release | Published to Chrome Web Store and Firefox Add-ons |
| Scheduled job ("Background Jobs" table in each doc) | Command `python -m <pkg>.jobs.<name>` | Same as service image | `CronJob` |

**Core:** `resana-backend` is a modular FastAPI monolith with execution roles `api`, `realtime`, `worker`, `scheduler`, `temporal-worker`, `ai-gateway`, and `render` (one image, multiple Deployments with different `args`). Module boundaries are enforced by `import-linter` in CI (→ [6.10](#610-module-boundaries-in-resana-backend)). `resana-frontend` is a Next.js monorepo with apps `talent` (`resana.ai`), `business` (`business.resana.ai`), and `miniapp` (Telegram and Bale Mini App).

---

## 5. Repository Structure for Each Project

Example: `resana-ai/tavan` (each project has the same shape; apps come from the service table of the product doc).

```text
tavan/
├── apps/
│   ├── api/                      # FastAPI  → ghcr.io/resana-ai/tavan/api
│   │   ├── pyproject.toml
│   │   ├── src/tavan_api/
│   │   ├── migrations/           # Alembic
│   │   └── tests/{unit,integration,contract}/
│   ├── grader/                   # Python worker → ghcr.io/resana-ai/tavan/grader
│   ├── sandbox/                  # Python worker (gVisor node pool)
│   ├── web/                      # Next.js 16 → ghcr.io/resana-ai/tavan/web
│   │   ├── src/{app,components,lib,i18n,styles,fonts}/
│   │   ├── e2e/                  # Playwright (+ demo.spec.ts for screenshots and GIFs)
│   │   └── stories/              # Storybook
│   └── player/                   # Next.js 16 → ghcr.io/resana-ai/tavan/player
├── packages/
│   ├── py-common/                # Shared Python code between api and workers (events, telemetry, auth)
│   └── ts-config/                # Shared tsconfig and eslint for frontends
├── deploy/
│   ├── docker/                   # python.Dockerfile · next.Dockerfile
│   └── helm/tavan/               # Product chart (depends on resana-service)
├── docs/
│   ├── adr/                      # 0001-*.md
│   ├── runbooks/                 # one runbook per alert
│   ├── diagrams/                 # *.py with diagrams library (CI renders)
│   ├── media/                    # CI output: screenshots, GIFs, diagrams
│   └── threat-model.md
├── prompts/                      # Versioned prompts + Eval suite (if product has AI)
├── load/                         # k6 scripts
├── .github/workflows/
├── compose.yaml
├── docker-bake.hcl
├── Makefile
├── pyproject.toml · uv.lock      # Python workspace
├── package.json · pnpm-lock.yaml · pnpm-workspace.yaml
└── README.md
```

**Structure rules:**

- **One repo, one product, one version.** All apps version and release together; the chart has the same version.
- Python is a **uv workspace** and TypeScript is a **pnpm workspace**; lockfiles are committed and CI installs with `--locked` / `--frozen-lockfile`.
- Shared code between products is **not copied**: either it's in Core (Platform API) or in platform packages (`@resana/ui`, `resana-service`).
- `Makefile` is the uniform interface across all repos:

```makefile
.PHONY: dev test e2e lint docs diagrams media
dev:       ## run the full stack locally
	docker compose up --build --watch
lint:      ## lint and type-check everything
	uv run ruff check . && uv run ruff format --check . && uv run mypy apps packages
	pnpm -r lint && pnpm -r typecheck
test:      ## unit + integration tests
	uv run pytest -m "not e2e" --cov
	pnpm -r test
e2e:       ## end-to-end tests against the compose stack
	docker compose up -d --wait && pnpm --filter web e2e
diagrams:  ## render docs/diagrams/*.py into docs/media/
	uv run --group docs python docs/diagrams/render.py
media:     ## screenshots and GIFs from Playwright demo specs
	pnpm --filter web exec playwright test --project=demo && ./docs/make-gifs.sh
docs: diagrams media
```

---

## 6. Backend — Python 3.14 and FastAPI

### 6.1 Principles

- **Python 3.14** (latest stable version) and **FastAPI** latest version; all I/O is `async`.
- **One service, one responsibility**: each `api` and `worker` in the product doc table is a separate app; `module ←` stays within the same package.
- **Shared contracts** in [docs/README.md §7](README.md) are implemented in code, not per-endpoint: RFC 9457 errors, cursor pagination, `Idempotency-Key`, `ETag`/`If-Match`, `X-Resana-Org`, scopes.
- **Layers:** `api` (HTTP and validation) ← `services` (business logic) ← `repositories` (data) and `domain` (pure rules without I/O). `domain` has no dependency on FastAPI or SQLAlchemy and is the core of unit tests.
- **Everything typed:** `mypy --strict`, Pydantic v2 for input and output, no raw `dict` at API boundaries.
- **OpenAPI is the source of truth:** the TypeScript frontend client is generated from it, and an incompatible change breaks CI (→ [15.2](#152-ciyml--every-pr-and-push)).

### 6.2 API Package Structure

```text
apps/api/
├── pyproject.toml
├── src/tavan_api/
│   ├── __main__.py          # python -m tavan_api  → uvicorn
│   ├── main.py              # create_app(), lifespan
│   ├── settings.py          # pydantic-settings
│   ├── db.py                # async engine + session
│   ├── ids.py               # new_id("asm") → asm_01J…
│   ├── errors.py            # Problem + RFC 9457 handlers
│   ├── pagination.py        # Page[T] + cursor
│   ├── security.py          # OIDC JWT, scopes, X-Resana-Org
│   ├── idempotency.py       # Idempotency-Key on effectful POSTs
│   ├── health.py            # /livez /readyz
│   ├── observability.py     # OpenTelemetry + structlog
│   ├── api/v1/              # one router per resource
│   ├── domain/              # pure rules (no I/O)
│   ├── services/            # use cases
│   ├── repositories/        # SQLAlchemy 2.1 async
│   ├── models/              # ORM models
│   ├── schemas/             # Pydantic request/response models
│   ├── events/              # outbox, CloudEvents, consumers
│   ├── platform/            # typed client for Resana Core /platform/v1
│   ├── mcp/                 # MCP tools of this product
│   └── jobs/                # CronJob entrypoints: python -m tavan_api.jobs.<name>
├── migrations/              # Alembic (async template)
└── tests/{unit,integration,contract}/
```

### 6.3 `pyproject.toml`

Repository root (virtual workspace):

```toml
[tool.uv.workspace]
members = ["apps/*", "packages/py-*"]
exclude = ["apps/web", "apps/player"]

[dependency-groups]
dev = [
  "ruff>=0.16",
  "mypy>=2.4",
  "pytest>=9.1",
  "pytest-cov>=7.1",
  "anyio>=4.15",
  "hypothesis>=6.168",
  "polyfactory>=3.3",
  "respx>=0.23",
  "testcontainers[postgres,kafka,redis,minio]>=4.15",
  "schemathesis>=4.29",
  "import-linter>=2",
]
docs = ["diagrams>=0.25"]

[tool.ruff]
target-version = "py314"
line-length = 100

[tool.ruff.lint]
select = ["E", "W", "F", "I", "N", "UP", "B", "S", "ASYNC", "PT", "SIM", "PERF", "RUF", "DTZ", "TRY", "FAST"]

[tool.ruff.lint.per-file-ignores]
"**/tests/**" = ["S101", "S106"]

[tool.mypy]
python_version = "3.14"
strict = true
plugins = ["pydantic.mypy"]

[tool.pytest.ini_options]
addopts = "-ra --strict-markers --strict-config"
markers = [
  "integration: needs Docker (Testcontainers)",
  "contract: OpenAPI and Platform API contract tests",
]
filterwarnings = ["error"]

[tool.coverage.run]
branch = true
source = ["apps", "packages"]
omit = ["*/migrations/*"]

[tool.coverage.report]
fail_under = 85
show_missing = true
skip_covered = true
```

API app:

```toml
[project]
name = "tavan-api"
version = "0.0.0"                       # release-please bumps it
requires-python = ">=3.14"
dependencies = [
  "fastapi[standard]>=0.142",
  "pydantic>=2.13",
  "pydantic-settings>=2.15",
  "sqlalchemy[asyncio]>=2.1",
  "asyncpg>=0.31",
  "alembic>=1.20",
  "httpx>=0.28",
  "pyjwt[crypto]>=2.15",
  "redis>=8.1",
  "aiokafka>=0.14",
  "structlog>=26.1",
  "opentelemetry-sdk>=1.45",
  "opentelemetry-exporter-otlp>=1.45",
  "opentelemetry-instrumentation-fastapi>=0.66b0",
  "opentelemetry-instrumentation-sqlalchemy>=0.66b0",
  "opentelemetry-instrumentation-httpx>=0.66b0",
  "mcp>=2.2",
  "tavan-common",
]

[tool.uv.sources]
tavan-common = { workspace = true }

[build-system]
requires = ["uv_build>=0.12,<0.13"]
build-backend = "uv_build"
```

### 6.4 Configuration, App Creation, and Health

```python
# settings.py
from functools import lru_cache

from pydantic import AnyHttpUrl, PostgresDsn, RedisDsn, SecretStr
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_prefix="TAVAN_", env_file=".env", extra="ignore")

    env: str = "dev"
    root_path: str = "/api"                      # HTTPRoute rewrites /api → /
    database_url: PostgresDsn                    # postgresql+asyncpg://…
    redis_url: RedisDsn
    kafka_bootstrap: str = "localhost:9092"
    oidc_issuer: AnyHttpUrl                      # Resana identity
    oidc_jwks_url: AnyHttpUrl
    oidc_audience: str = "tavan"
    platform_api_url: AnyHttpUrl                 # https://api.resana.ai/platform/v1
    platform_client_id: str = "tavan"
    platform_client_secret: SecretStr
    otel_endpoint: str | None = None             # http://otel-collector:4317
    cors_origins: list[str] = []


@lru_cache
def get_settings() -> Settings:
    return Settings()  # type: ignore[call-arg]
```

```python
# main.py
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from tavan_api.api.v1 import router as v1
from tavan_api.db import create_sessionmaker
from tavan_api.errors import install_problem_handlers
from tavan_api.health import router as health
from tavan_api.mcp import mcp_app
from tavan_api.observability import setup_telemetry
from tavan_api.settings import get_settings


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncIterator[None]:
    engine, sessionmaker = create_sessionmaker(str(get_settings().database_url))
    app.state.sessionmaker = sessionmaker
    try:
        yield
    finally:
        await engine.dispose()


def create_app() -> FastAPI:
    settings = get_settings()
    app = FastAPI(
        title="Tavan API",
        version="1.4.0",                 # injected from the release version at build time
        root_path=settings.root_path,
        lifespan=lifespan,
    )
    install_problem_handlers(app)
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
        expose_headers=["ETag", "RateLimit-Limit", "RateLimit-Remaining", "RateLimit-Reset"],
    )
    app.include_router(health)
    app.include_router(v1, prefix="/v1")
    app.mount("/mcp", mcp_app)          # MCP server (Streamable HTTP) for the Core MCP gateway
    setup_telemetry(app, service_name="tavan-api", endpoint=settings.otel_endpoint)
    return app


app = create_app()
```

```python
# __main__.py
import uvicorn


def main() -> None:
    uvicorn.run(
        "tavan_api.main:app",
        host="0.0.0.0",  # noqa: S104 — container port
        port=8000,
        proxy_headers=True,
        forwarded_allow_ips="*",
        log_config=None,                 # structlog owns logging
        timeout_graceful_shutdown=20,
    )


if __name__ == "__main__":
    main()
```

```python
# health.py
from fastapi import APIRouter, Request, Response, status
from sqlalchemy import text

router = APIRouter(include_in_schema=False)


@router.get("/livez")
async def livez() -> dict[str, str]:
    return {"status": "ok"}


@router.get("/readyz")
async def readyz(request: Request, response: Response) -> dict[str, str]:
    try:
        async with request.app.state.sessionmaker() as session:
            await session.execute(text("SELECT 1"))
    except Exception:  # noqa: BLE001 — readiness must never raise
        response.status_code = status.HTTP_503_SERVICE_UNAVAILABLE
        return {"status": "unavailable"}
    return {"status": "ok"}
```

- One Uvicorn process per pod; scaling by pod count (HPA), not by `--workers`.
- `SIGTERM` ← readiness immediately becomes `503`, in-flight requests complete within 20 seconds; `preStop` waits 5 seconds for Envoy to remove the route.

### 6.5 Implementing API Contracts

**Identifiers** — ULID-like with type prefix, from `uuid.uuid7()` which is in the Python 3.14 standard library:

```python
# ids.py
import base64
import uuid

_CROCKFORD = str.maketrans("ABCDEFGHIJKLMNOPQRSTUVWXYZ234567", "0123456789ABCDEFGHJKMNPQRSTVWXYZ")


def new_id(prefix: str) -> str:
    """Time-ordered, URL-safe id such as asm_01J9ZK3Q…; sortable like ULID."""
    raw = base64.b32encode(uuid.uuid7().bytes).decode().rstrip("=")
    return f"{prefix}_{raw.translate(_CROCKFORD)}"
```

**Errors (RFC 9457)**:

```python
# errors.py
from typing import Any

from fastapi import FastAPI, Request
from fastapi.encoders import jsonable_encoder
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from opentelemetry import trace

PROBLEM_BASE = "https://tavan.resana.ai/problems/"


class Problem(Exception):
    def __init__(self, status: int, slug: str, title: str, detail: str | None = None, **extra: Any) -> None:
        super().__init__(title)
        self.status, self.slug, self.title, self.detail, self.extra = status, slug, title, detail, extra


def _trace_id() -> str:
    ctx = trace.get_current_span().get_span_context()
    return format(ctx.trace_id, "032x") if ctx.is_valid else ""


def _problem(status: int, slug: str, title: str, detail: str | None, instance: str, **extra: Any) -> JSONResponse:
    body = {
        "type": PROBLEM_BASE + slug,
        "title": title,
        "status": status,
        "detail": detail,
        "instance": instance,
        "code": slug.replace("-", "_"),
        "trace_id": _trace_id(),
        **extra,
    }
    return JSONResponse(jsonable_encoder(body), status_code=status, media_type="application/problem+json")


def install_problem_handlers(app: FastAPI) -> None:
    @app.exception_handler(Problem)
    async def problem_handler(request: Request, exc: Problem) -> JSONResponse:
        return _problem(exc.status, exc.slug, exc.title, exc.detail, request.url.path, **exc.extra)

    @app.exception_handler(RequestValidationError)
    async def validation_handler(request: Request, exc: RequestValidationError) -> JSONResponse:
        return _problem(422, "validation-error", "Invalid input", None, request.url.path, errors=exc.errors())
```

`title` and `detail` text is filled from translation files (`fa`/`en`) based on `Accept-Language`; `type` and `code` are never translated.

**Cursor pagination**:

```python
# pagination.py
import base64
import json
from datetime import datetime

from pydantic import BaseModel


class Page[T](BaseModel):
    items: list[T]
    next_cursor: str | None = None


def encode_cursor(created_at: datetime, row_id: str) -> str:
    raw = json.dumps([created_at.isoformat(), row_id]).encode()
    return base64.urlsafe_b64encode(raw).decode().rstrip("=")


def decode_cursor(cursor: str) -> tuple[datetime, str]:
    created_at, row_id = json.loads(base64.urlsafe_b64decode(cursor + "=" * (-len(cursor) % 4)))
    return datetime.fromisoformat(created_at), row_id
```

**Authentication, scopes, and organization** — "Sign in with Resana" token is verified with JWKS; organization membership is checked with `POST /platform/v1/authz/check` (with short cache):

```python
# security.py
from collections.abc import Awaitable, Callable
from dataclasses import dataclass
from functools import cache
from typing import Annotated

import anyio
import jwt
from fastapi import Depends, Header
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from tavan_api.errors import Problem
from tavan_api.settings import get_settings

bearer = HTTPBearer(auto_error=False)


@dataclass(frozen=True, slots=True)
class Principal:
    sub: str
    scopes: frozenset[str]
    org_id: str | None


@cache
def _jwks() -> jwt.PyJWKClient:
    return jwt.PyJWKClient(str(get_settings().oidc_jwks_url), cache_keys=True, lifespan=300)


async def current_principal(
    creds: Annotated[HTTPAuthorizationCredentials | None, Depends(bearer)],
    x_resana_org: Annotated[str | None, Header()] = None,
) -> Principal:
    if creds is None:
        raise Problem(401, "unauthenticated", "Authentication required")
    settings = get_settings()
    try:
        key = await anyio.to_thread.run_sync(_jwks().get_signing_key_from_jwt, creds.credentials)
        claims = jwt.decode(
            creds.credentials,
            key.key,
            algorithms=["RS256", "ES256"],
            audience=settings.oidc_audience,
            issuer=str(settings.oidc_issuer).rstrip("/"),
        )
    except jwt.PyJWTError as exc:
        raise Problem(401, "invalid-token", "Invalid or expired token") from exc
    return Principal(sub=claims["sub"], scopes=frozenset(claims.get("scope", "").split()), org_id=x_resana_org)


def require_scope(scope: str) -> Callable[..., Awaitable[Principal]]:
    async def dependency(principal: Annotated[Principal, Depends(current_principal)]) -> Principal:
        if scope not in principal.scopes:
            raise Problem(403, "insufficient-scope", "Missing scope", required_scope=scope)
        return principal

    return dependency
```

**A complete router** — list with cursor, create with `Idempotency-Key`, update with `If-Match`:

```python
# api/v1/assessments.py
from typing import Annotated

from fastapi import APIRouter, Depends, Header, Query, Response, status

from tavan_api.errors import Problem
from tavan_api.idempotency import idempotent
from tavan_api.pagination import Page
from tavan_api.repositories.assessments import AssessmentRepo, get_repo
from tavan_api.schemas.assessments import AssessmentCreate, AssessmentOut, AssessmentPatch, AssessmentStatus
from tavan_api.security import Principal, require_scope

router = APIRouter(prefix="/assessments", tags=["assessments"])
Reader = Annotated[Principal, Depends(require_scope("tavan.assessments:read"))]
Writer = Annotated[Principal, Depends(require_scope("tavan.assessments:write"))]
Repo = Annotated[AssessmentRepo, Depends(get_repo)]


@router.get("")
async def list_assessments(
    principal: Reader,
    repo: Repo,
    limit: Annotated[int, Query(ge=1, le=100)] = 20,
    cursor: str | None = None,
    status_: Annotated[AssessmentStatus | None, Query(alias="status")] = None,
) -> Page[AssessmentOut]:
    rows, next_cursor = await repo.list(org_id=principal.org_id, status=status_, limit=limit, cursor=cursor)
    return Page(items=[AssessmentOut.model_validate(r) for r in rows], next_cursor=next_cursor)


@router.post("", status_code=status.HTTP_201_CREATED, dependencies=[Depends(idempotent)])
async def create_assessment(body: AssessmentCreate, principal: Writer, repo: Repo, response: Response) -> AssessmentOut:
    created = await repo.create(org_id=principal.org_id, actor=principal.sub, data=body)
    response.headers["ETag"] = f'"{created.version}"'
    return AssessmentOut.model_validate(created)


@router.patch("/{assessment_id}")
async def update_assessment(
    assessment_id: str,
    body: AssessmentPatch,
    principal: Writer,
    repo: Repo,
    response: Response,
    if_match: Annotated[str, Header()],
) -> AssessmentOut:
    current = await repo.get(assessment_id, org_id=principal.org_id)
    if current is None:
        raise Problem(404, "not-found", "Assessment not found")
    if if_match != f'"{current.version}"':
        raise Problem(412, "version-conflict", "Resource changed", current_version=current.version)
    updated = await repo.update(current, body, actor=principal.sub)
    response.headers["ETag"] = f'"{updated.version}"'
    return AssessmentOut.model_validate(updated)
```

`idempotent` keeps the key with the request body hash in Valkey for 24 hours: a duplicate request receives the same previous response; the same key with a different body receives `422 idempotency-key-reused`. Rate limiting is enforced in Envoy Gateway, and the service passes through the `RateLimit-*` headers from the Envoy response.

### 6.6 Data and Migration

```python
# db.py
from sqlalchemy.ext.asyncio import AsyncEngine, AsyncSession, async_sessionmaker, create_async_engine
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column


class Base(DeclarativeBase):
    pass


class TenantMixin:
    tenant_id: Mapped[str] = mapped_column(index=True)   # + Row-Level Security in PostgreSQL


def create_sessionmaker(url: str) -> tuple[AsyncEngine, async_sessionmaker[AsyncSession]]:
    engine = create_async_engine(url, pool_size=10, max_overflow=5, pool_pre_ping=True, pool_recycle=1800)
    return engine, async_sessionmaker(engine, expire_on_commit=False)
```

- **Each product has its own database** (CloudNativePG cluster in the product namespace); no service reads another service's database.
- **Alembic** with async template; every migration is reviewed in PR and tested on an anonymized copy of staging.
- **expand → migrate → contract**: a new column is added nullable, new code writes to both, backfill in a separate Job, and the old column is dropped in the next release. Destructive and long-running migrations are prohibited in the same release.
- Migrations run with a `PreSync` Job in Argo CD (→ [11.5](#115-other-components)).
- RLS is enabled on `tenant_id` in Postgres, and each request session sets `SET LOCAL app.tenant_id`.

### 6.7 Events: Outbox, CloudEvents, and Idempotent Consumption

```python
# events/outbox.py
from datetime import datetime

from aiokafka import AIOKafkaProducer
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker
from sqlalchemy.orm import Mapped, mapped_column

from tavan_api.db import Base


class OutboxEvent(Base):
    __tablename__ = "outbox"
    id: Mapped[str] = mapped_column(primary_key=True)          # CloudEvents id (new_id("evt"))
    topic: Mapped[str]                                          # e.g. tavan.attempt
    key: Mapped[str]                                            # partition key = entity id
    payload: Mapped[bytes]                                      # structured CloudEvent JSON, IDs only
    created_at: Mapped[datetime] = mapped_column(server_default=func.now())
    published_at: Mapped[datetime | None]


async def relay(sessionmaker: async_sessionmaker[AsyncSession], producer: AIOKafkaProducer, batch: int = 200) -> int:
    async with sessionmaker() as session, session.begin():
        rows = (
            await session.scalars(
                select(OutboxEvent)
                .where(OutboxEvent.published_at.is_(None))
                .order_by(OutboxEvent.id)
                .limit(batch)
                .with_for_update(skip_locked=True)
            )
        ).all()
        for event in rows:
            await producer.send_and_wait(
                event.topic,
                key=event.key.encode(),
                value=event.payload,
                headers=[("content-type", b"application/cloudevents+json")],
            )
            event.published_at = func.now()
    return len(rows)
```

- An event is written to the `outbox` **in the same transaction** as the data change; the relay (a small worker) publishes it.
- Content per contract: only IDs and status; never personal data.
- Consumers record each CloudEvent `id` in the `processed_events` table with `INSERT … ON CONFLICT DO NOTHING`; a duplicate event has no effect.
- For each public event there is a JSON Schema in `contracts/events/<name>.json`, and CI checks backward compatibility with the published version.

### 6.8 Workers, Temporal, and CronJob

- **Kafka consumer:** `aiokafka` with consumer group named after the service, manual commit after processing, clean shutdown with `SIGTERM`; scaling with KEDA based on lag.
- **Long-running processes** (Pazira contracts, Kadr multi-channel posting, agent missions): Temporal Python SDK; workflows are deterministic and activities are idempotent.
- **Scheduled jobs** ("Background Jobs" table in each product doc): each job is a `jobs/<name>.py` module with `main()` and becomes a `CronJob` in Helm with `concurrencyPolicy: Forbid`.
- **Heavy AI work** goes through `POST /platform/v1/ai/...` in Core; no product holds external model keys.

### 6.9 MCP

Each product has an MCP Server on the `/mcp` path of its API (Streamable HTTP). The MCP gateway in Core publishes tools with product prefix (`tavan.invite_to_assessment`) and enforces the authority class.

```python
# mcp/__init__.py — names follow the official MCP Python SDK
from mcp.server.fastmcp import FastMCP

from tavan_api.mcp.tools import get_attempt_result, list_my_badges

server = FastMCP("tavan", stateless_http=True)
server.tool(name="get_attempt_result", description="Score, level and integrity status of an attempt")(get_attempt_result)
server.tool(name="list_my_badges", description="Badges of the current user with verify links")(list_my_badges)
mcp_app = server.streamable_http_app()
```

Each tool requires the same scope as its equivalent REST endpoint and returns `pending_approval`/`requires_human` per contract.

### 6.10 Module Boundaries in `resana-backend`

Core is a modular monolith; module boundaries are locked with `import-linter` in CI: each module only imports from another module's public `api.py`.

```toml
[tool.importlinter]
root_package = "resana"

[[tool.importlinter.contracts]]
name = "Modules talk only through their public api"
type = "independence"
modules = [
  "resana.modules.identity", "resana.modules.orgs", "resana.modules.billing", "resana.modules.consent",
  "resana.modules.comms", "resana.modules.files", "resana.modules.audit", "resana.modules.ai",
  "resana.modules.documents", "resana.modules.integrations", "resana.modules.agents", "resana.modules.products",
  "resana.modules.profiles", "resana.modules.companies", "resana.modules.jobs", "resana.modules.applications",
  "resana.modules.search", "resana.modules.skills", "resana.modules.matching",
]
ignore_imports = ["resana.modules.** -> resana.modules.*.api"]
```

### 6.11 Backend Code Quality

| Tool | Rule |
|---|---|
| `ruff check` and `ruff format` | No errors; security (`S`), async (`ASYNC`), and FastAPI (`FAST`) rules enabled |
| `mypy --strict` | No errors; `Any` only with justification |
| Test coverage | Overall ≥ 85%, `domain/` ≥ 95%, no PR decreases coverage |
| Complexity | Function over 60 lines or cyclomatic complexity over 10 only with justification in PR |
| Dependencies | Only with `uv add`; `uv.lock` always committed; unmaintained or incompatible-license packages prohibited |
| Logging | Only `structlog` with JSON; no personal data (name, phone, email, response text); identifiers are allowed |

---

## 7. Frontend — Next.js 16

### 7.1 Principles

- **Beauty is part of the definition of done**, not an afterthought: every page is built from the design system (→ [8](#8-design-palette-typography-icons-and-motion)), has light and dark modes, and its screenshot is in the README.
- **RTL-first:** default `fa` with `dir="rtl"`; all spacing with logical classes (`ms-*`, `pe-*`, `start-*`, `end-*`); directional icons are mirrored in RTL.
- **App Router, Server Components, and Cache Components**; client-side JavaScript only where interaction is needed.
- **Fast on Iran's internet:** self-hosted fonts and images, no CDN or Google services, hard performance budgets (→ [7.8](#78-performance-and-accessibility)).
- **Typed from backend to UI:** the API client is generated from the same FastAPI OpenAPI.

### 7.2 App Structure

```text
apps/web/
├── package.json
├── next.config.ts
├── proxy.ts                    # Next.js 16: locale + session gate (replaces middleware.ts)
├── instrumentation.ts          # OpenTelemetry
├── src/
│   ├── app/[locale]/
│   │   ├── layout.tsx
│   │   ├── (marketing)/page.tsx
│   │   └── (app)/assessments/[id]/page.tsx
│   ├── components/             # product components on top of @resana/ui
│   ├── lib/api/                # schema.d.ts (generated) + client.ts
│   ├── i18n/                   # routing.ts · request.ts · messages/{fa,en}.json
│   ├── styles/globals.css      # Tailwind CSS 4 + Resana tokens
│   └── fonts/                  # Vazirmatn[wght].woff2 · Sora[wght].woff2 (OFL, self-hosted)
├── e2e/                        # Playwright specs, demo.spec.ts
└── stories/                    # Storybook
```

### 7.3 `package.json`, `next.config.ts`, and `proxy.ts`

```json
{
  "name": "web",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "lint": "eslint .",
    "typecheck": "tsc --noEmit",
    "test": "vitest run --coverage",
    "e2e": "playwright test",
    "storybook": "storybook dev -p 6006",
    "api:types": "openapi-typescript ../api/openapi.json -o src/lib/api/schema.d.ts"
  },
  "dependencies": {
    "@resana/ui": "^3.0.0",
    "@tanstack/react-query": "^5.104.1",
    "lucide-react": "^1.49.0",
    "motion": "^13.5.0",
    "next": "^16.3.8",
    "next-intl": "^4.14.8",
    "openapi-fetch": "^0.17.0",
    "react": "^19.3.0",
    "react-dom": "^19.3.0",
    "react-hook-form": "^7.89.0",
    "zod": "^4.6.5"
  },
  "devDependencies": {
    "@axe-core/playwright": "^4.13.0",
    "@playwright/test": "^1.63.0",
    "@tailwindcss/postcss": "^4.3.3",
    "@testing-library/react": "^16.3.3",
    "@types/node": "^24",
    "@types/react": "^19",
    "eslint": "^10.11.0",
    "eslint-config-next": "^16.3.8",
    "openapi-typescript": "^7.13.0",
    "prettier": "^3.9.9",
    "storybook": "^10.6.1",
    "tailwindcss": "^4.3.3",
    "typescript": "^7.0.2",
    "vitest": "^5.0.3"
  }
}
```

```ts
// next.config.ts
import path from "node:path";
import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

const config: NextConfig = {
  output: "standalone",                                   // small runtime image
  outputFileTracingRoot: path.join(import.meta.dirname, "../.."),
  reactCompiler: true,
  cacheComponents: true,
  typedRoutes: true,
  poweredByHeader: false,
  images: { formats: ["image/avif", "image/webp"] },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), geolocation=()" },
        ],
      },
    ];
  },
};

export default withNextIntl(config);
```

```ts
// proxy.ts — Next.js 16 renamed middleware.ts to proxy.ts
import createMiddleware from "next-intl/middleware";
import { routing } from "./src/i18n/routing";

export default createMiddleware(routing);

export const config = {
  matcher: ["/((?!api|_next|_vercel|.*\\..*).*)"],
};
```

```ts
// src/i18n/routing.ts
import { defineRouting } from "next-intl/routing";

export const routing = defineRouting({
  locales: ["fa", "en"],
  defaultLocale: "fa",
  localePrefix: "as-needed",
});
```

### 7.4 Design Tokens in Tailwind CSS 4

```css
/* src/styles/globals.css */
@import "tailwindcss";
@import "@resana/ui/styles.css";

@custom-variant dark (&:where([data-theme="dark"], [data-theme="dark"] *));

@theme {
  /* Resana palette — brand/README.md */
  --color-copper: #ff9a4d;
  --color-red-copper: #ff5c47;
  --color-violet: #8b5cf6;
  --color-sky: #38bdf8;
  --color-ink-950: #0b1020;
  --color-ink-900: #151b36;
  --color-ink-700: #3a4166;
  --color-ink-500: #5b6275;
  --color-ink-400: #9aa3b8;
  --color-ink-100: #f4f2ec;
  --color-paper: #f6f4ef;

  /* text-safe shades for links and labels on light surfaces (WCAG AA) */
  --color-sky-700: #0369a1;
  --color-violet-700: #6d28d9;
  --color-copper-700: #c2410c;

  --font-sans: var(--font-vazirmatn), var(--font-sora), ui-sans-serif, system-ui, sans-serif;
  --font-latin: var(--font-sora), var(--font-vazirmatn), ui-sans-serif, sans-serif;

  --radius-card: 1.25rem;          /* the squircle feel of the product icons */
  --radius-control: 0.75rem;
  --shadow-glow: 0 0 0 1px rgb(255 255 255 / 0.06), 0 18px 48px -18px rgb(56 189 248 / 0.45);
  --ease-flow: cubic-bezier(0.2, 0.8, 0.2, 1);
}

@theme inline {
  --color-bg: var(--bg);
  --color-surface: var(--surface);
  --color-fg: var(--fg);
  --color-muted: var(--muted);
  --color-line: var(--line);
  --color-accent: var(--accent);
}

@layer base {
  :root {
    --bg: var(--color-paper);
    --surface: #ffffff;
    --fg: var(--color-ink-950);
    --muted: var(--color-ink-500);
    --line: rgb(11 16 32 / 0.08);
    --accent: var(--color-sky-700);
  }
  [data-theme="dark"] {
    --bg: var(--color-ink-950);
    --surface: var(--color-ink-900);
    --fg: var(--color-ink-100);
    --muted: var(--color-ink-400);
    --line: rgb(255 255 255 / 0.08);
    --accent: var(--color-sky);
  }
  html:lang(fa) body { line-height: 1.9; }
  html:lang(en) body { line-height: 1.6; }
}

@utility bg-flow {
  background-image: linear-gradient(90deg, var(--color-copper), var(--color-red-copper), var(--color-violet), var(--color-sky));
}
```

### 7.5 Layout, Fonts, and Direction

```tsx
// src/app/[locale]/layout.tsx
import type { Metadata } from "next";
import localFont from "next/font/local";
import { notFound } from "next/navigation";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { routing } from "@/i18n/routing";
import "@/styles/globals.css";

const vazirmatn = localFont({ src: "../../fonts/Vazirmatn[wght].woff2", variable: "--font-vazirmatn", weight: "100 900", display: "swap" });
const sora = localFont({ src: "../../fonts/Sora[wght].woff2", variable: "--font-sora", weight: "100 800", display: "swap" });

export const metadata: Metadata = {
  title: { default: "توان", template: "%s · توان" },
  icons: { icon: "/icon.svg", apple: "/apple-touch-icon.png" },   // copied from brand/products/tavan
};

export default async function LocaleLayout({ children, params }: LayoutProps<"/[locale]">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  return (
    <html
      lang={locale}
      dir={locale === "fa" ? "rtl" : "ltr"}
      className={`${vazirmatn.variable} ${sora.variable}`}
      suppressHydrationWarning
    >
      <body className="min-h-dvh bg-bg font-sans text-fg antialiased">
        <NextIntlClientProvider>{children}</NextIntlClientProvider>
      </body>
    </html>
  );
}
```

### 7.6 Example Component: Expected Visual Quality

```tsx
// src/components/product-hero.tsx
"use client";

import { motion, useReducedMotion } from "motion/react";
import { ArrowLeft } from "lucide-react";
import { Button } from "@resana/ui/button";
import { ProductIcon } from "@resana/ui/product-icon";
import { useTranslations } from "next-intl";

export function ProductHero() {
  const t = useTranslations("hero");
  const reduce = useReducedMotion();
  return (
    <section className="relative isolate overflow-hidden rounded-card bg-surface px-6 py-16 shadow-glow sm:px-12">
      <div aria-hidden className="absolute -top-24 start-1/2 -z-10 size-[36rem] -translate-x-1/2 rounded-full bg-flow opacity-20 blur-3xl rtl:translate-x-1/2" />
      <motion.div
        initial={reduce ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: [0.2, 0.8, 0.2, 1] }}
        className="mx-auto flex max-w-3xl flex-col items-center gap-6 text-center"
      >
        <ProductIcon product="tavan" size={72} />
        <h1 className="text-balance text-4xl font-extrabold tracking-tight sm:text-5xl">{t("title")}</h1>
        <p className="max-w-prose text-pretty text-lg text-muted">{t("subtitle")}</p>
        <div className="flex flex-wrap justify-center gap-3">
          <Button size="lg" className="bg-flow text-white">
            {t("start")}
            <ArrowLeft className="size-5 ltr:rotate-180" aria-hidden />
          </Button>
          <Button size="lg" variant="outline">{t("forEmployers")}</Button>
        </div>
      </motion.div>
    </section>
  );
}
```

### 7.7 Data, Authentication, and Typed Client

```ts
// src/lib/api/client.ts
import "server-only";
import createClient from "openapi-fetch";
import { cookies } from "next/headers";
import type { paths } from "./schema";

export async function api() {
  const token = (await cookies()).get("resana_session")?.value;   // httpOnly, set by the BFF callback
  return createClient<paths>({
    baseUrl: process.env.API_INTERNAL_URL,                          // http://tavan-api.tavan.svc:8000
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
}
```

```tsx
// src/app/[locale]/(app)/assessments/page.tsx
import { Suspense } from "react";
import { AssessmentTable, AssessmentTableSkeleton } from "@/components/assessment-table";
import { api } from "@/lib/api/client";

async function Assessments() {
  const { data, error } = await (await api()).GET("/v1/assessments", { params: { query: { limit: 20 } } });
  if (error) throw new Error(error.title);
  return <AssessmentTable page={data} />;
}

export default function Page() {
  return (
    <Suspense fallback={<AssessmentTableSkeleton />}>
      <Assessments />
    </Suspense>
  );
}
```

- **Login:** "Sign in with Resana" (OIDC, Authorization Code + PKCE) in a server-side route handler; token only in `httpOnly`, `Secure`, `SameSite=Lax` cookie; never in `localStorage`.
- **Write:** Server Actions or TanStack Query for interactive pages; form validation with Zod and React Hook Form, same rules as server.
- **Cache:** Public data (catalog, company page) with `"use cache"` and `cacheLife`; user data never shared-cached.
- **Date and number:** `Intl.DateTimeFormat("fa-IR-u-ca-persian")` for Jalali dates and `Intl.NumberFormat("fa-IR")` for Persian digits; amounts displayed in Toman.

### 7.8 Performance and Accessibility

| Metric | Budget (mid-range mobile, Iran 4G) |
|---|---|
| LCP | < 2.5s (p75) |
| INP | < 200ms |
| CLS | < 0.1 |
| JavaScript per route | < 170KB gzip |
| Fonts | Only Vazirmatn and Sora variable, subset, `font-display: swap` |
| Lighthouse (performance · accessibility · best practices · SEO) | ≥ 95 in all four |

- **WCAG 2.2 AA:** Full keyboard operation, 2px sky-blue focus ring, Persian screen reader labels, text contrast ≥ 4.5:1, `prefers-reduced-motion` respected.
- **Low-data mode:** Key pages usable without JavaScript (Server Components + progressive forms).

### 7.9 "Extremely Beautiful" Checklist

- [ ] Spacing on a 4/8 pixel grid; no arbitrary numbers in classes.
- [ ] Cards with `--radius-card` corners and `--shadow-glow` in dark mode, matching product icons.
- [ ] copper_blue gradient (`bg-flow`) only for primary action, progress bar, and highlight; not for long text.
- [ ] Every empty, error, and loading state designed: empty state with product icon, skeleton shaped like real content, error with next step.
- [ ] Animations short (150–400ms with `--ease-flow`), meaningful, and disabled with `prefers-reduced-motion`.
- [ ] Persian typography: `line-height` 1.9, no letter-spacing, correct ZWNJ, Persian digits in Persian text.
- [ ] Dark mode equally designed and tested as light mode (both screenshots in README).
- [ ] Mobile-first: every page at 360px without horizontal scroll.

---

## 8. Design: Palette, Typography, Icons, and Motion

All products are from one family: same palette, same modular logo style, same components. Source of truth is [`brand/README.md`](../brand/README.md) and the `@resana/ui` package.

<p align="center">
  <img src="../brand/brand-board.png" width="720" alt="Resana brand board">
</p>
<p align="center">
  <img src="../brand/products-board.png" width="720" alt="Resana product icons">
</p>

### 8.1 Palette and Semantic Tokens

| Token | HEX | Role in UI | Text on it? |
|---|---|---|---|
| `copper` | `#FF9A4D` | Gradient start, job-seeker-side highlight, warning indicator | No (for text: `copper-700` `#C2410C`) |
| `red-copper` | `#FF5C47` | Error and destructive action, gradient midpoint | Only large white text |
| `violet` | `#8B5CF6` | AI, "human/core", special badges | For text: `violet-700` `#6D28D9` |
| `sky` | `#38BDF8` | Link and focus in dark mode, employer side, information | For light text: `sky-700` `#0369A1` |
| `ink-950` | `#0B1020` | Primary text in light mode, dark background | — |
| `ink-900` | `#151B36` | Card surface in dark mode | — |
| `ink-500` | `#5B6275` | Muted text in light mode | — |
| `ink-400` | `#9AA3B8` | Muted text in dark mode | — |
| `paper` | `#F6F4EF` | Light background | — |

- **copper_blue gradient** (`copper → red-copper → violet → sky`) always flows in the direction of flow (right-to-left in RTL) and only for emphasis.
- **Chart colors** in order: `sky`, `copper`, `violet`, `red-copper`, then 60% tints of the same; color is never the sole carrier of meaning (labels and patterns too).
- **States:** success `#16A34A`, warning `copper-700`, error `red-copper`, info `sky-700`.

### 8.2 Typography

| Use | Font | Notes |
|---|---|---|
| Persian text and UI | **Vazirmatn** (variable, OFL) | Weight 400 body, 500 label, 700–800 heading |
| Latin text and UI, code, Latin numerals | **Sora** (variable, OFL) | — |
| **Logo only** | Kalameh, Didar, IRANSansX | Commercial license; **never in UI, email, or document** |

Size scale: `12 · 14 · 16 · 18 · 20 · 24 · 30 · 36 · 48`; Persian body text 16px with `line-height` 1.9.

### 8.3 Icons

- **Each product icon** comes from `brand/products/<id>/` and is used in: favicon, `apple-touch-icon`, PWA icon, app header, product card in Core launcher, README, and repo social preview image.
- **UI icons:** `lucide-react` with `strokeWidth={1.75}` and sizes 16, 20, and 24; directional icons (arrows, chevrons) are mirrored in RTL.
- **Illustrations** (empty states, onboarding) in the modular logo style: separate rounded lines, first color copper, last color sky blue.
- `@resana/ui/product-icon` has the icon of every product as an SVG component; manual SVG copy in repos is prohibited.

### 8.4 Motion and Interaction

| Type | Duration | Easing |
|---|---|---|
| hover and focus | 120–150ms | `ease-out` |
| Menu, dialog, toast open | 200–250ms | `--ease-flow` |
| Page and layout change | 300–400ms | `--ease-flow` |

The animated Resana mark (`brand/logo/resana-mark-animated.svg`) is used for full-page loading; it stays static with `prefers-reduced-motion`.

### 8.5 Components and Storybook

- All base components (Button, Input, Select, Dialog, Table, Tabs, Toast, Jalali DatePicker, EmptyState, Skeleton, ProductIcon) come from `@resana/ui`; product repos only build their own specific components.
- Every product component has a story in Storybook with `fa`/`en`, light/dark, and mobile states; Storybook interaction and accessibility tests run in CI.

---

## 9. Tests

### 9.1 Test Pyramid and Gates

| Layer | Tool | What | Where It Runs | Gate |
|---|---|---|---|---|
| Unit (backend) | pytest · Hypothesis · polyfactory | `domain/`, `services/` with I/O substitutes | Every PR | Coverage ≥ 85%, `domain/` ≥ 95% |
| Unit (frontend) | Vitest · Testing Library | Components, hooks, `lib/` | Every PR | Coverage ≥ 80% |
| Integration | pytest + **Testcontainers** (PostgreSQL 18, Valkey, Redpanda, MinIO) | Repository, migration, outbox, consumers, API with real database | Every PR | All green |
| Contract (own API) | **Schemathesis** on OpenAPI | All endpoints against schema; generated edge cases | Every PR | No 5xx errors and schema violations |
| Contract (compatibility) | `oasdiff` and event JSON Schema check | Incompatible OpenAPI or event change | Every PR | No breaking change without new version |
| Contract (Core) | Prism mock of published `/platform/v1` OpenAPI | Product's Platform API client | Every PR | All green |
| E2E | **Playwright** on full `compose.yaml` stack | Main flows of product doc (§2), `fa` and `en`, desktop and mobile | Every PR (critical paths) and nightly (all) | All green, no flaky |
| Accessibility | `@axe-core/playwright` · Storybook a11y | Every E2E page | Every PR | No serious violations |
| Visual | `toHaveScreenshot` in Playwright | Key pages light/dark | Every PR | Diff over threshold ← review |
| Web performance | Lighthouse CI | Key pages | Every PR | [7.8](#78-performance-and-accessibility) budget |
| Load | **k6** | Product doc SLO scenarios (§12) | Nightly on staging | SLO thresholds |
| Security | ZAP baseline | Preview environment | Nightly | No High findings |
| AI | Golden Eval suite | Every prompt in §7 of product doc | Every change in `prompts/` and nightly | Same table threshold |

**Rules:** A flaky test is quarantined within 24 hours and fixed within 5 days; test data is Persian and synthetic and **no real personal data** is in fixtures; every bug first gets a failing test.

### 9.2 Unit — Backend

```python
# apps/api/tests/unit/test_pagination.py
from datetime import UTC, datetime

from hypothesis import given
from hypothesis import strategies as st

from tavan_api.pagination import decode_cursor, encode_cursor


@given(
    created_at=st.datetimes(timezones=st.just(UTC)),
    row_id=st.text(alphabet="0123456789ABCDEFGHJKMNPQRSTVWXYZ", min_size=26, max_size=26),
)
def test_cursor_round_trip(created_at: datetime, row_id: str) -> None:
    assert decode_cursor(encode_cursor(created_at, row_id)) == (created_at, row_id)
```

### 9.3 API and Integration with Testcontainers

```python
# apps/api/tests/conftest.py
from collections.abc import AsyncIterator, Iterator

import pytest
from alembic import command
from alembic.config import Config
from httpx import ASGITransport, AsyncClient
from testcontainers.postgres import PostgresContainer

from tavan_api.main import create_app
from tavan_api.security import Principal, current_principal


@pytest.fixture(scope="session")
def anyio_backend() -> str:
    return "asyncio"


@pytest.fixture(scope="session")
def database_url() -> Iterator[str]:
    with PostgresContainer("postgres:18-alpine", driver="asyncpg") as pg:
        url = pg.get_connection_url()
        cfg = Config("apps/api/alembic.ini")
        cfg.set_main_option("sqlalchemy.url", url)
        command.upgrade(cfg, "head")
        yield url


@pytest.fixture
async def client(database_url: str, monkeypatch: pytest.MonkeyPatch) -> AsyncIterator[AsyncClient]:
    monkeypatch.setenv("TAVAN_DATABASE_URL", database_url)
    app = create_app()
    app.dependency_overrides[current_principal] = lambda: Principal(
        sub="usr_test", scopes=frozenset({"tavan.assessments:read", "tavan.assessments:write"}), org_id="org_test"
    )
    async with app.router.lifespan_context(app):
        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as http:
            yield http
```

```python
# apps/api/tests/integration/test_assessments_api.py
import pytest
from httpx import AsyncClient

pytestmark = [pytest.mark.anyio, pytest.mark.integration]


async def test_create_then_conditional_update(client: AsyncClient) -> None:
    created = await client.post(
        "/v1/assessments",
        json={"title": "حسابدار ارشد", "test_ids": ["tst_accounting_basic"]},
        headers={"Idempotency-Key": "c0ffee00-0000-4000-8000-000000000001"},
    )
    assert created.status_code == 201
    etag = created.headers["ETag"]

    stale = await client.patch(f"/v1/assessments/{created.json()['id']}", json={"title": "x"}, headers={"If-Match": '"0"'})
    assert stale.status_code == 412
    assert stale.headers["content-type"] == "application/problem+json"
    assert stale.json()["type"] == "https://tavan.resana.ai/problems/version-conflict"

    ok = await client.patch(f"/v1/assessments/{created.json()['id']}", json={"title": "حسابدار"}, headers={"If-Match": etag})
    assert ok.status_code == 200


async def test_list_is_cursor_paginated(client: AsyncClient) -> None:
    page = (await client.get("/v1/assessments", params={"limit": 1})).json()
    assert set(page) == {"items", "next_cursor"}
```

### 9.4 Contract with Schemathesis and oasdiff

```bash
# start the API against the compose stack, then fuzz every operation against its own schema
uv run schemathesis run http://localhost:8000/openapi.json --checks all --max-examples 50

# fail the PR on breaking OpenAPI changes compared with the last release
oasdiff breaking https://github.com/resana-ai/tavan/releases/latest/download/openapi.json apps/api/openapi.json --fail-on ERR
```

### 9.5 Unit — Frontend

```tsx
// apps/web/src/components/product-hero.test.tsx
import { render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { expect, test } from "vitest";
import messages from "@/i18n/messages/fa.json";
import { ProductHero } from "./product-hero";

test("renders the Persian hero with a primary action", () => {
  render(
    <NextIntlClientProvider locale="fa" messages={messages}>
      <ProductHero />
    </NextIntlClientProvider>,
  );
  expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(messages.hero.title);
  expect(screen.getByRole("button", { name: messages.hero.start })).toBeEnabled();
});
```

### 9.6 E2E with Playwright and axe

```ts
// apps/web/playwright.config.ts
import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  retries: process.env.CI ? 2 : 0,
  reporter: [["html", { open: "never" }], ["github"]],
  use: { baseURL: process.env.BASE_URL ?? "http://localhost:3000", locale: "fa-IR", trace: "retain-on-failure" },
  projects: [
    { name: "desktop-fa", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile-fa", use: { ...devices["Pixel 7"] } },
    { name: "desktop-en", use: { ...devices["Desktop Firefox"], locale: "en-US" } },
    { name: "demo", testMatch: /demo\.spec\.ts/, use: { ...devices["Desktop Chrome"], video: { mode: "on", size: { width: 1280, height: 800 } } } },
  ],
});
```

```ts
// apps/web/e2e/assessment.spec.ts
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("employer creates an assessment and invites a candidate", async ({ page }) => {
  await page.goto("/org/assessments/new");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await page.getByLabel("عنوان آزمون").fill("حسابدار ارشد");
  await page.getByRole("button", { name: "افزودن از کتابخانه" }).click();
  await page.getByRole("option", { name: "حسابداری عمومی" }).click();
  await page.getByRole("button", { name: "انتشار" }).click();
  await expect(page.getByRole("status")).toContainText("منتشر شد");

  const a11y = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag22aa"]).analyze();
  expect(a11y.violations).toEqual([]);
  await expect(page).toHaveScreenshot("assessment-published.png", { fullPage: true });
});
```

### 9.7 Load with k6

```js
// load/smoke.js — thresholds mirror §12 SLOs of the product doc
import http from "k6/http";
import { check } from "k6";

export const options = {
  scenarios: { steady: { executor: "constant-arrival-rate", rate: 200, timeUnit: "1s", duration: "5m", preAllocatedVUs: 100 } },
  thresholds: {
    http_req_failed: ["rate<0.001"],
    "http_req_duration{route:list}": ["p(95)<300"],
  },
};

export default function () {
  const res = http.get(`${__ENV.BASE_URL}/api/v1/tests?limit=20`, { tags: { route: "list" } });
  check(res, { "status is 200": (r) => r.status === 200 });
}
```

### 9.8 AI Eval

Any product that has a "Prompt List" in its doc has a `prompts/` folder with this structure, and CI runs it like a test:

```text
prompts/
├── grade-essay/
│   ├── prompt.md            # versioned prompt (id: prompts/tavan/grade-essay)
│   ├── golden.jsonl         # human-labelled cases (synthetic or consented, never raw PII)
│   └── eval.py              # computes the metric of the product doc (e.g. QWK ≥ 0.75)
└── conftest.py
```

A new prompt or model version is only published in the `ai` module registry when its Eval passes the threshold in §7 of the product doc; the result is commented on the PR.

---

## 10. Docker and Local Development

### 10.1 Python Service Dockerfile (api and workers)

One Dockerfile for all Python apps in the repo; the app is selected with `--build-arg APP=api`.

```dockerfile
# deploy/docker/python.Dockerfile
# syntax=docker/dockerfile:1
ARG PYTHON_VERSION=3.14

FROM ghcr.io/astral-sh/uv:0.12 AS uv

FROM python:${PYTHON_VERSION}-slim AS build
COPY --from=uv /uv /uvx /bin/
ARG APP
ENV UV_COMPILE_BYTECODE=1 \
    UV_LINK_MODE=copy \
    UV_PYTHON_DOWNLOADS=never \
    UV_PROJECT_ENVIRONMENT=/opt/venv
WORKDIR /src
# 1) third-party dependencies only: cached until uv.lock changes
RUN --mount=type=cache,target=/root/.cache/uv \
    --mount=type=bind,source=uv.lock,target=uv.lock \
    --mount=type=bind,source=pyproject.toml,target=pyproject.toml \
    --mount=type=bind,source=apps,target=apps \
    --mount=type=bind,source=packages,target=packages \
    uv sync --locked --no-dev --package "tavan-${APP}" --no-install-workspace
# 2) the app and workspace packages, installed non-editable
COPY . .
RUN --mount=type=cache,target=/root/.cache/uv \
    uv sync --locked --no-dev --package "tavan-${APP}" --no-editable

FROM python:${PYTHON_VERSION}-slim AS runtime
ARG APP
LABEL org.opencontainers.image.source="https://github.com/resana-ai/tavan" \
      org.opencontainers.image.vendor="Resana AI" \
      org.opencontainers.image.licenses="LicenseRef-Proprietary"
RUN groupadd --system --gid 10001 app \
 && useradd --system --uid 10001 --gid 10001 --home-dir /nonexistent --shell /usr/sbin/nologin app
COPY --from=build --chown=10001:10001 /opt/venv /opt/venv
ENV PATH="/opt/venv/bin:${PATH}" PYTHONUNBUFFERED=1 PYTHONDONTWRITEBYTECODE=1
USER 10001:10001
EXPOSE 8000
ENTRYPOINT ["python", "-m"]
CMD ["tavan_api"]
```

### 10.2 Next.js App Dockerfile

```dockerfile
# deploy/docker/next.Dockerfile
# syntax=docker/dockerfile:1
ARG NODE_VERSION=24

FROM node:${NODE_VERSION}-alpine AS base
RUN apk add --no-cache libc6-compat && npm install --global pnpm@12
WORKDIR /repo

FROM base AS deps
ARG APP=web
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/${APP}/package.json apps/${APP}/
COPY packages/ts-config/package.json packages/ts-config/
RUN --mount=type=cache,id=pnpm,target=/root/.local/share/pnpm/store \
    pnpm install --frozen-lockfile --filter "${APP}..."

FROM deps AS build
ARG APP=web
COPY . .
ENV NEXT_TELEMETRY_DISABLED=1
RUN pnpm --filter "${APP}" build

FROM node:${NODE_VERSION}-alpine AS runtime
ARG APP=web
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3000 HOSTNAME=0.0.0.0 APP=${APP}
WORKDIR /app
RUN addgroup -S -g 10001 app && adduser -S -u 10001 -G app app
COPY --from=build --chown=10001:10001 /repo/apps/${APP}/.next/standalone ./
COPY --from=build --chown=10001:10001 /repo/apps/${APP}/.next/static ./apps/${APP}/.next/static
COPY --from=build --chown=10001:10001 /repo/apps/${APP}/public ./apps/${APP}/public
USER 10001
EXPOSE 3000
CMD ["sh", "-c", "exec node apps/${APP}/server.js"]
```

### 10.3 Image Rules

| Rule | Value |
|---|---|
| User | Non-root, UID/GID `10001` |
| Filesystem | Read-only in Kubernetes; only `/tmp` writable (`emptyDir`) |
| Architecture | `linux/amd64` and `linux/arm64` |
| Size | api < 200MB, web < 180MB (CI reports growth over 10%) |
| Labels | `org.opencontainers.image.{source,revision,version,created,licenses,vendor}` |
| Base | Only official images with exact tag; Renovate pins digest |
| Scan | Trivy with no fixable `CRITICAL` or `HIGH`; hadolint with no errors |
| Signature and provenance | SBOM and provenance at build, cosign signing at release (→ [15.3](#153-releaseyml--publishing-to-ghcr)) |

### 10.4 `docker-bake.hcl`

```hcl
variable "TAG" { default = "dev" }
variable "REGISTRY" { default = "ghcr.io/resana-ai/tavan" }

group "default" { targets = ["api", "grader", "sandbox", "web", "player"] }

target "_python" {
  dockerfile = "deploy/docker/python.Dockerfile"
  platforms  = ["linux/amd64", "linux/arm64"]
  attest     = ["type=provenance,mode=max", "type=sbom"]
}
target "_next" {
  dockerfile = "deploy/docker/next.Dockerfile"
  platforms  = ["linux/amd64", "linux/arm64"]
  attest     = ["type=provenance,mode=max", "type=sbom"]
}

target "api" {
  inherits = ["_python"]
  args     = { APP = "api" }
  tags     = ["${REGISTRY}/api:${TAG}"]
}

target "grader" {
  inherits = ["_python"]
  args     = { APP = "grader" }
  tags     = ["${REGISTRY}/grader:${TAG}"]
}

target "sandbox" {
  inherits = ["_python"]
  args     = { APP = "sandbox" }
  tags     = ["${REGISTRY}/sandbox:${TAG}"]
}

target "web" {
  inherits = ["_next"]
  args     = { APP = "web" }
  tags     = ["${REGISTRY}/web:${TAG}"]
}

target "player" {
  inherits = ["_next"]
  args     = { APP = "player" }
  tags     = ["${REGISTRY}/player:${TAG}"]
}
```

### 10.5 `compose.yaml` — The Whole Product on a Laptop

`make dev` brings up everything: product apps, data, mock OIDC, Core Platform API mock, and observability stack. Docker Hub images are read from the mirror (→ [21](#21-iran-restrictions-and-solutions)).

```yaml
name: tavan

x-python: &python
  build: { context: ., dockerfile: deploy/docker/python.Dockerfile }
  env_file: [.env.dev]
  depends_on:
    postgres: { condition: service_healthy }
    valkey: { condition: service_healthy }
    redpanda: { condition: service_healthy }

services:
  api:
    <<: *python
    build: { context: ., dockerfile: deploy/docker/python.Dockerfile, args: { APP: api } }
    command: ["tavan_api"]
    ports: ["8000:8000"]
    healthcheck:
      test: ["CMD", "python", "-c", "import urllib.request; urllib.request.urlopen('http://localhost:8000/readyz')"]
      interval: 5s
      retries: 20
    develop:
      watch:
        - { action: sync+restart, path: apps/api/src, target: /src/apps/api/src }

  grader:
    <<: *python
    build: { context: ., dockerfile: deploy/docker/python.Dockerfile, args: { APP: grader } }
    command: ["tavan_grader"]

  web:
    build: { context: ., dockerfile: deploy/docker/next.Dockerfile, args: { APP: web } }
    environment:
      API_INTERNAL_URL: http://api:8000
      OIDC_ISSUER: http://oidc:8080/resana
    ports: ["3000:3000"]
    depends_on:
      api: { condition: service_healthy }

  postgres:
    image: ${MIRROR:-docker.io}/library/postgres:18-alpine
    environment: { POSTGRES_USER: tavan, POSTGRES_PASSWORD: tavan, POSTGRES_DB: tavan }
    healthcheck: { test: ["CMD-SHELL", "pg_isready -U tavan"], interval: 3s, retries: 30 }
    volumes: [pg:/var/lib/postgresql]

  valkey:
    image: ${MIRROR:-docker.io}/valkey/valkey:9-alpine
    healthcheck: { test: ["CMD", "valkey-cli", "ping"], interval: 3s, retries: 30 }

  redpanda:
    image: ${MIRROR:-docker.io}/redpandadata/redpanda:v26.2.2
    command: ["redpanda", "start", "--mode", "dev-container", "--smp", "1", "--overprovisioned"]
    healthcheck: { test: ["CMD", "rpk", "cluster", "health", "--exit-when-healthy"], interval: 5s, retries: 30 }

  minio:
    image: ${MIRROR:-docker.io}/minio/minio:latest
    command: ["server", "/data", "--console-address", ":9001"]
    ports: ["9001:9001"]

  oidc:                                   # stands in for "Sign in with Resana"
    image: ghcr.io/navikt/mock-oauth2-server:latest
    environment: { SERVER_PORT: "8080" }

  platform:                               # mock of Resana Core /platform/v1 from its published OpenAPI
    image: ${MIRROR:-docker.io}/stoplight/prism:5
    command: ["mock", "-h", "0.0.0.0", "https://github.com/resana-ai/resana-backend/releases/latest/download/platform-v1.yaml"]

  otel:                                   # Grafana + Prometheus + Loki + Tempo in one container for dev
    image: ${MIRROR:-docker.io}/grafana/otel-lgtm:latest
    ports: ["3001:3000"]

  mailpit:
    image: ${MIRROR:-docker.io}/axllent/mailpit:latest
    ports: ["8025:8025"]

volumes:
  pg: {}
```

- `.env.dev` is in the repo and only has placeholder values; personal `.env` is in `.gitignore`.
- Devcontainer (`.devcontainer/devcontainer.json`) installs the same tools: Python 3.14 with uv, Node 24 with pnpm, Docker-in-Docker, helm, kubeconform, tofu, ansible.

---

## 11. Kubernetes and Helm

### 11.1 Principles

- **One product = one namespace = one Helm chart** named after the product (`tavan`), published to `oci://ghcr.io/resana-ai/charts/tavan` with the same release version.
- Product charts are built on the shared library chart **`resana-service`** (repo `helm-charts`) so security, probes, labels, and policies are identical across all products.
- **Pod Security Standards: `restricted`** for all product namespaces; Kyverno enforces the remaining rules (→ [17](#17-security-and-supply-chain)).
- **Gateway API** with Envoy Gateway for ingress; each product has its own `HTTPRoute`.
- **Secrets never in Git:** External Secrets Operator reads from Vault.
- Every workload has: requests and limits, three probes, `PodDisruptionBudget`, `topologySpreadConstraints`, `NetworkPolicy` with default deny, `ServiceMonitor`.

### 11.2 Chart Structure

```text
deploy/helm/tavan/
├── Chart.yaml
├── values.yaml              # defaults; per-environment values live in resana-ai/gitops
├── values.schema.json       # validated by helm lint and CI
└── templates/
    ├── _helpers.tpl
    ├── deployment.yaml      # one Deployment per component (web, player, api, grader, sandbox)
    ├── service.yaml
    ├── hpa.yaml · scaledobject.yaml · pdb.yaml
    ├── httproute.yaml
    ├── networkpolicy.yaml
    ├── externalsecret.yaml · configmap.yaml · serviceaccount.yaml
    ├── servicemonitor.yaml
    ├── cronjobs.yaml
    ├── migrate-job.yaml
    ├── postgres-cluster.yaml   # CloudNativePG
    └── tests/smoke.yaml        # helm test
```

```yaml
# Chart.yaml
apiVersion: v2
name: tavan
description: Tavan — skill tests and verifiable badges
type: application
version: 1.4.0          # chart version == release version (release-please)
appVersion: "1.4.0"
icon: https://raw.githubusercontent.com/resana-ai/resana/main/brand/products/tavan/tavan-icon-512.png
dependencies:
  - name: resana-service
    version: "~3.0.0"
    repository: oci://ghcr.io/resana-ai/charts
```

### 11.3 `values.yaml`

```yaml
image:
  registry: ghcr.io
  repository: resana-ai/tavan
  tag: ""                       # defaults to .Chart.AppVersion

host: tavan.resana.ai
gateway: { name: public, namespace: envoy-gateway-system }

components:
  web:
    enabled: true
    port: 3000
    path: /
    replicas: 3
    resources: { requests: { cpu: 100m, memory: 192Mi }, limits: { memory: 384Mi } }
    autoscaling: { enabled: true, minReplicas: 3, maxReplicas: 10, targetCPU: 70 }
    probes: { liveness: /api/healthz, readiness: /api/healthz }
  player:
    enabled: true
    port: 3000
    path: /t
    replicas: 3
    resources: { requests: { cpu: 100m, memory: 192Mi }, limits: { memory: 384Mi } }
    autoscaling: { enabled: true, minReplicas: 3, maxReplicas: 20, targetCPU: 60 }
    probes: { liveness: /api/healthz, readiness: /api/healthz }
  api:
    enabled: true
    port: 8000
    path: /api
    rewritePrefix: /            # FastAPI runs with root_path=/api
    args: ["tavan_api"]
    replicas: 3
    resources: { requests: { cpu: 250m, memory: 256Mi }, limits: { memory: 512Mi } }
    autoscaling: { enabled: true, minReplicas: 3, maxReplicas: 20, targetCPU: 65 }
    probes: { liveness: /livez, readiness: /readyz, startup: /livez }
  grader:
    enabled: true
    args: ["tavan_grader"]
    resources: { requests: { cpu: 500m, memory: 512Mi }, limits: { memory: 1Gi } }
    keda: { enabled: true, topic: tavan.attempt, consumerGroup: tavan-grader, lagThreshold: "50", minReplicas: 1, maxReplicas: 30 }
  sandbox:
    enabled: true
    args: ["tavan_sandbox"]
    runtimeClassName: gvisor          # untrusted code: isolated node pool (see §13–14)
    nodeSelector: { resana.ai/pool: sandbox }
    resources: { requests: { cpu: "1", memory: 1Gi }, limits: { memory: 2Gi } }
    keda: { enabled: true, topic: tavan-int.runs, consumerGroup: tavan-sandbox, lagThreshold: "10", minReplicas: 2, maxReplicas: 60 }

cronJobs:
  - { name: expire-invitations, schedule: "0 * * * *", args: ["tavan_api.jobs.expire_invitations"] }
  - { name: irt-calibration, schedule: "30 1 * * *", component: grader, args: ["tavan_grader.jobs.calibrate"] }

secrets:
  store: vault
  path: products/tavan             # Vault KV path read by External Secrets

postgres:
  instances: 3
  storage: 50Gi
  backups: { objectStore: tavan-backups, retention: 30d }
```

### 11.4 Deployment (Per Component)

```yaml
{{- range $name, $c := .Values.components }}
{{- if $c.enabled }}
---
apiVersion: apps/v1
kind: Deployment
metadata:
  name: {{ $.Release.Name }}-{{ $name }}
  labels:
    {{- include "resana-service.labels" $ | nindent 4 }}
    app.kubernetes.io/component: {{ $name }}
spec:
  {{- if not (and $c.autoscaling $c.autoscaling.enabled) }}
  replicas: {{ $c.replicas | default 1 }}
  {{- end }}
  revisionHistoryLimit: 5
  strategy:
    type: RollingUpdate
    rollingUpdate: { maxSurge: 25%, maxUnavailable: 0 }
  selector:
    matchLabels:
      {{- include "resana-service.selectorLabels" $ | nindent 6 }}
      app.kubernetes.io/component: {{ $name }}
  template:
    metadata:
      labels:
        {{- include "resana-service.selectorLabels" $ | nindent 8 }}
        app.kubernetes.io/component: {{ $name }}
      annotations:
        checksum/config: {{ include (print $.Template.BasePath "/configmap.yaml") $ | sha256sum }}
    spec:
      serviceAccountName: {{ $.Release.Name }}
      automountServiceAccountToken: false
      {{- with $c.runtimeClassName }}
      runtimeClassName: {{ . }}
      {{- end }}
      {{- with $c.nodeSelector }}
      nodeSelector: {{- toYaml . | nindent 8 }}
      {{- end }}
      securityContext:
        runAsNonRoot: true
        runAsUser: 10001
        runAsGroup: 10001
        fsGroup: 10001
        seccompProfile: { type: RuntimeDefault }
      topologySpreadConstraints:
        - maxSkew: 1
          topologyKey: topology.kubernetes.io/zone
          whenUnsatisfiable: ScheduleAnyway
          labelSelector:
            matchLabels:
              {{- include "resana-service.selectorLabels" $ | nindent 14 }}
              app.kubernetes.io/component: {{ $name }}
      terminationGracePeriodSeconds: 30
      containers:
        - name: {{ $name }}
          image: "{{ $.Values.image.registry }}/{{ $.Values.image.repository }}/{{ $name }}:{{ $.Values.image.tag | default $.Chart.AppVersion }}"
          imagePullPolicy: IfNotPresent
          {{- with $c.args }}
          args: {{- toYaml . | nindent 12 }}
          {{- end }}
          {{- if $c.port }}
          ports:
            - { name: http, containerPort: {{ $c.port }} }
          {{- end }}
          envFrom:
            - configMapRef: { name: {{ $.Release.Name }}-config }
            - secretRef: { name: {{ $.Release.Name }}-secrets }
          resources: {{- toYaml $c.resources | nindent 12 }}
          securityContext:
            allowPrivilegeEscalation: false
            readOnlyRootFilesystem: true
            capabilities: { drop: ["ALL"] }
          {{- with $c.probes }}
          startupProbe:
            httpGet: { path: {{ .startup | default .liveness }}, port: http }
            periodSeconds: 2
            failureThreshold: 30
          livenessProbe:
            httpGet: { path: {{ .liveness }}, port: http }
            periodSeconds: 10
          readinessProbe:
            httpGet: { path: {{ .readiness }}, port: http }
            periodSeconds: 5
          {{- end }}
          lifecycle:
            preStop:
              sleep: { seconds: 5 }
          volumeMounts:
            - { name: tmp, mountPath: /tmp }
      volumes:
        - name: tmp
          emptyDir: { sizeLimit: 256Mi }
{{- end }}
{{- end }}
```

### 11.5 Other Components

```yaml
# HTTPRoute — Gateway API (Envoy Gateway)
apiVersion: gateway.networking.k8s.io/v1
kind: HTTPRoute
metadata:
  name: tavan
spec:
  parentRefs:
    - { name: public, namespace: envoy-gateway-system }
  hostnames: ["tavan.resana.ai"]
  rules:
    - matches: [{ path: { type: PathPrefix, value: /api } }]
      filters:
        - type: URLRewrite
          urlRewrite: { path: { type: ReplacePrefixMatch, replacePrefixMatch: / } }
      backendRefs: [{ name: tavan-api, port: 8000 }]
    - matches: [{ path: { type: PathPrefix, value: /t } }]
      backendRefs: [{ name: tavan-player, port: 3000 }]
    - matches: [{ path: { type: PathPrefix, value: / } }]
      backendRefs: [{ name: tavan-web, port: 3000 }]
---
# HPA
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: tavan-api
spec:
  scaleTargetRef: { apiVersion: apps/v1, kind: Deployment, name: tavan-api }
  minReplicas: 3
  maxReplicas: 20
  metrics:
    - type: Resource
      resource: { name: cpu, target: { type: Utilization, averageUtilization: 65 } }
  behavior:
    scaleDown: { stabilizationWindowSeconds: 300 }
---
# KEDA — workers scale on Kafka lag
apiVersion: keda.sh/v1alpha1
kind: ScaledObject
metadata:
  name: tavan-grader
spec:
  scaleTargetRef: { name: tavan-grader }
  minReplicaCount: 1
  maxReplicaCount: 30
  triggers:
    - type: kafka
      metadata:
        bootstrapServers: kafka-bootstrap.kafka.svc:9092
        consumerGroup: tavan-grader
        topic: tavan.attempt
        lagThreshold: "50"
---
# PodDisruptionBudget
apiVersion: policy/v1
kind: PodDisruptionBudget
metadata:
  name: tavan-api
spec:
  minAvailable: 2
  selector:
    matchLabels: { app.kubernetes.io/name: tavan, app.kubernetes.io/component: api }
---
# NetworkPolicy — default deny, then allow only what is needed
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: default-deny
spec:
  podSelector: {}
  policyTypes: [Ingress, Egress]
---
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: tavan-api
spec:
  podSelector:
    matchLabels: { app.kubernetes.io/component: api }
  policyTypes: [Ingress, Egress]
  ingress:
    - from:
        - namespaceSelector: { matchLabels: { kubernetes.io/metadata.name: envoy-gateway-system } }
        - podSelector: { matchLabels: { app.kubernetes.io/component: web } }
      ports: [{ port: 8000 }]
  egress:
    - to: [{ podSelector: { matchLabels: { cnpg.io/cluster: tavan-pg } } }]
      ports: [{ port: 5432 }]
    - to: [{ namespaceSelector: { matchLabels: { kubernetes.io/metadata.name: kafka } } }]
      ports: [{ port: 9092 }]
    - to: [{ namespaceSelector: { matchLabels: { kubernetes.io/metadata.name: core } } }]
      ports: [{ port: 8000 }]
    - to: [{ namespaceSelector: {}, podSelector: { matchLabels: { k8s-app: kube-dns } } }]
      ports: [{ port: 53, protocol: UDP }, { port: 53, protocol: TCP }]
---
# ExternalSecret — secrets come from Vault, never from Git
apiVersion: external-secrets.io/v1
kind: ExternalSecret
metadata:
  name: tavan-secrets
spec:
  refreshInterval: 1h
  secretStoreRef: { kind: ClusterSecretStore, name: vault }
  target: { name: tavan-secrets }
  dataFrom:
    - extract: { key: products/tavan }
---
# ServiceMonitor
apiVersion: monitoring.coreos.com/v1
kind: ServiceMonitor
metadata:
  name: tavan-api
spec:
  selector:
    matchLabels: { app.kubernetes.io/component: api }
  endpoints:
    - { port: http, path: /metrics, interval: 30s }
---
# Database migration before each sync
apiVersion: batch/v1
kind: Job
metadata:
  name: tavan-migrate-{{ .Release.Revision }}
  annotations:
    argocd.argoproj.io/hook: PreSync
    argocd.argoproj.io/hook-delete-policy: BeforeHookCreation,HookSucceeded
spec:
  backoffLimit: 1
  activeDeadlineSeconds: 900
  template:
    spec:
      restartPolicy: Never
      securityContext: { runAsNonRoot: true, runAsUser: 10001, seccompProfile: { type: RuntimeDefault } }
      containers:
        - name: migrate
          image: ghcr.io/resana-ai/tavan/api:{{ .Chart.AppVersion }}
          args: ["alembic", "upgrade", "head"]
          envFrom: [{ secretRef: { name: tavan-secrets } }]
          securityContext: { allowPrivilegeEscalation: false, readOnlyRootFilesystem: true, capabilities: { drop: ["ALL"] } }
---
# CronJob (one per row of the "background jobs" table of the product doc)
apiVersion: batch/v1
kind: CronJob
metadata:
  name: tavan-expire-invitations
spec:
  schedule: "0 * * * *"
  timeZone: Asia/Tehran
  concurrencyPolicy: Forbid
  successfulJobsHistoryLimit: 3
  failedJobsHistoryLimit: 5
  jobTemplate:
    spec:
      backoffLimit: 2
      template:
        spec:
          restartPolicy: Never
          containers:
            - name: job
              image: ghcr.io/resana-ai/tavan/api:{{ .Chart.AppVersion }}
              args: ["tavan_api.jobs.expire_invitations"]
              envFrom: [{ secretRef: { name: tavan-secrets } }]
```

### 11.6 Each Product's Database: CloudNativePG

```yaml
apiVersion: postgresql.cnpg.io/v1
kind: Cluster
metadata:
  name: tavan-pg
spec:
  instances: 3
  imageName: ghcr.io/cloudnative-pg/postgresql:18
  storage: { size: 50Gi }
  postgresql:
    parameters: { max_connections: "200", shared_buffers: "1GB" }
  bootstrap:
    initdb: { database: tavan, owner: tavan }
  plugins:
    - name: barman-cloud.cloudnative-pg.io     # WAL archive + base backups to S3
      isWALArchiver: true
      parameters: { barmanObjectName: tavan-backups }
  monitoring: { enablePodMonitor: true }
---
apiVersion: postgresql.cnpg.io/v1
kind: Pooler
metadata:
  name: tavan-pg-pooler
spec:
  cluster: { name: tavan-pg }
  instances: 2
  type: rw
  pgbouncer: { poolMode: transaction }
```

### 11.7 Chart Validation in CI

```bash
helm dependency build deploy/helm/tavan
helm lint deploy/helm/tavan --strict --values deploy/helm/tavan/values.yaml
helm template tavan deploy/helm/tavan \
  | kubeconform -strict -summary -kubernetes-version 1.37.0 \
      -schema-location default \
      -schema-location 'https://raw.githubusercontent.com/datreeio/CRDs-catalog/main/{{.Group}}/{{.ResourceKind}}_{{.ResourceAPIVersion}}.json'
kyverno apply ../helm-charts/policies/ --resource <(helm template tavan deploy/helm/tavan)
ct install --charts deploy/helm/tavan       # chart-testing: real install on an ephemeral kind cluster + helm test
```

---

## 12. GitOps with Argo CD and Progressive Delivery

### 12.1 `gitops` Repository

```text
gitops/
├── bootstrap/                      # app-of-apps: Argo CD manages itself and the add-ons
├── platform/                       # Envoy Gateway, cert-manager, ESO, KEDA, Kyverno, CNPG, kube-prometheus-stack, OTel
├── appsets/products.yaml           # one ApplicationSet for every product × environment
└── envs/
    ├── staging/
    │   ├── products/tavan.yaml     # { product, env, cluster, chartVersion }
    │   └── values/tavan.yaml       # environment values (replicas, hosts, resources)
    └── production/
        ├── products/tavan.yaml
        └── values/tavan.yaml
```

```yaml
# envs/production/products/tavan.yaml — the only line CD changes on release
product: tavan
env: production
cluster: https://prod.k8s.resana.internal
chartVersion: 1.4.0
```

```yaml
# appsets/products.yaml
apiVersion: argoproj.io/v1alpha1
kind: ApplicationSet
metadata:
  name: products
  namespace: argocd
spec:
  goTemplate: true
  goTemplateOptions: ["missingkey=error"]
  generators:
    - git:
        repoURL: https://github.com/resana-ai/gitops.git
        revision: main
        files:
          - path: "envs/*/products/*.yaml"
  template:
    metadata:
      name: "{{ .product }}-{{ .env }}"
      labels: { resana.ai/product: "{{ .product }}", resana.ai/env: "{{ .env }}" }
    spec:
      project: "{{ .env }}"
      sources:
        - repoURL: ghcr.io/resana-ai/charts          # Helm OCI on GHCR (replicated to Harbor in-country)
          chart: "{{ .product }}"
          targetRevision: "{{ .chartVersion }}"
          helm:
            releaseName: "{{ .product }}"
            valueFiles: ["$values/envs/{{ .env }}/values/{{ .product }}.yaml"]
        - repoURL: https://github.com/resana-ai/gitops.git
          targetRevision: main
          ref: values
      destination:
        server: "{{ .cluster }}"
        namespace: "{{ .product }}"
      syncPolicy:
        automated: { prune: true, selfHeal: true }
        syncOptions: [CreateNamespace=true, ServerSideApply=true]
        managedNamespaceMetadata:
          labels:
            pod-security.kubernetes.io/enforce: restricted
```

### 12.2 Environments

| Environment | Source | Promotion | Data |
|---|---|---|---|
| `preview` | Every PR (ApplicationSet with PR generator) in namespace `pr-<n>-<product>` | Automatic, deleted when PR closes | Synthetic Persian seed |
| `staging` | Latest release | Automatic with bot PR to `gitops` | Anonymized copy |
| `production` | Approved release | PR to `gitops` + `production` environment approval in GitHub | Real |

### 12.3 Progressive Delivery with Argo Rollouts

`api` and `web` apps in production are released with canary, and if SLO degrades, they automatically roll back:

```yaml
apiVersion: argoproj.io/v1alpha1
kind: Rollout
metadata:
  name: tavan-api
spec:
  workloadRef: { apiVersion: apps/v1, kind: Deployment, name: tavan-api, scaleDown: progressively }
  strategy:
    canary:
      steps:
        - setWeight: 10
        - pause: { duration: 5m }
        - analysis: { templates: [{ templateName: slo-check }] }
        - setWeight: 50
        - pause: { duration: 10m }
        - analysis: { templates: [{ templateName: slo-check }] }
        - setWeight: 100
---
apiVersion: argoproj.io/v1alpha1
kind: AnalysisTemplate
metadata:
  name: slo-check
spec:
  metrics:
    - name: error-rate
      interval: 1m
      count: 5
      successCondition: result[0] < 0.01
      provider:
        prometheus:
          address: http://prometheus.monitoring.svc:9090
          query: |
            sum(rate(http_server_request_duration_seconds_count{service="tavan-api",http_response_status_code=~"5.."}[2m]))
            / sum(rate(http_server_request_duration_seconds_count{service="tavan-api"}[2m]))
```

---

## 13. OpenTofu / Terraform

### 13.1 Principles

- All infrastructure resources (network, machines, load balancer, DNS, object storage, node pools, Vault) are created **only with code** in the `resana-ai/infra` repository; manual changes in the console are prohibited, and nightly drift is reported.
- **OpenTofu is the default execution tool**, and HCL code is kept compatible with Terraform (except the `encryption` block which is OpenTofu-only).
- Modules are small, versioned, and tested; environments only call modules with different values.
- State in internal S3 with file locking and **client-side encryption**; CI access with OIDC, not long-lived keys.

### 13.2 Structure

```text
infra/
├── tofu/
│   ├── modules/
│   │   ├── network/            # VPC/subnets, security groups, NAT
│   │   ├── node-pool/          # VM groups for Kubernetes (general, sandbox, gpu)
│   │   ├── load-balancer/
│   │   ├── object-storage/     # buckets for backups, files, tfstate
│   │   ├── dns/
│   │   └── vault/              # auth backends + policies per product
│   └── live/
│       ├── staging/{network,cluster,storage,vault}/
│       └── production/{network,cluster,storage,vault}/
└── ansible/                    # → §14
```

### 13.3 Versions, Backend, and State Encryption

```hcl
# live/production/cluster/versions.tf
terraform {
  required_version = ">= 1.10"

  required_providers {
    openstack = { source = "terraform-provider-openstack/openstack", version = "~> 3.0" }
    vault     = { source = "hashicorp/vault", version = "~> 5.0" }
  }

  backend "s3" {
    bucket                      = "resana-tfstate"
    key                         = "production/cluster/terraform.tfstate"
    region                      = "ir-thr-1"
    endpoints                   = { s3 = "https://s3.internal.resana.ai" }
    use_path_style              = true
    use_lockfile                = true
    skip_credentials_validation = true
    skip_region_validation      = true
    skip_requesting_account_id  = true
    skip_metadata_api_check     = true
  }

  # OpenTofu only: client-side state encryption
  encryption {
    key_provider "pbkdf2" "main" {
      passphrase = var.state_passphrase
    }
    method "aes_gcm" "main" {
      keys = key_provider.pbkdf2.main
    }
    state { method = method.aes_gcm.main }
    plan { method = method.aes_gcm.main }
  }
}
```

> The internal IaaS that has an OpenStack-compatible API is managed with the `openstack` provider; if the chosen cloud has a different official provider, only the inside of the modules changes and the module interface stays fixed.

### 13.4 Example Module: Node Pool

```hcl
# modules/node-pool/variables.tf
variable "name" {
  type = string
  validation {
    condition     = can(regex("^[a-z][a-z0-9-]{2,30}$", var.name))
    error_message = "name must be lowercase kebab-case, 3–31 chars."
  }
}
variable "node_count" {
  type    = number
  default = 3
  validation {
    condition     = var.node_count >= 1 && var.node_count <= 50
    error_message = "node_count must be between 1 and 50."
  }
}
variable "flavor" { type = string }
variable "network_id" { type = string }
variable "pool_label" { type = string } # general | sandbox | gpu
variable "ssh_key" { type = string }

variable "image_name" {
  type    = string
  default = "ubuntu-24.04"
}
```

```hcl
# modules/node-pool/main.tf
resource "openstack_compute_instance_v2" "node" {
  count       = var.node_count
  name        = "${var.name}-${count.index + 1}"
  flavor_name = var.flavor
  image_name  = var.image_name
  key_pair    = var.ssh_key

  network { uuid = var.network_id }

  metadata = {
    "resana.ai/pool"       = var.pool_label
    "resana.ai/managed-by" = "opentofu"
  }

  lifecycle { create_before_destroy = true }
}
```

```hcl
# modules/node-pool/outputs.tf — consumed by Ansible as an inventory
output "ansible_inventory" {
  value = yamlencode({
    (var.pool_label) = {
      hosts = { for n in openstack_compute_instance_v2.node : n.name => { ansible_host = n.access_ip_v4 } }
    }
  })
}
```

### 13.5 Module Testing

```hcl
# modules/node-pool/tests/node_pool.tftest.hcl
mock_provider "openstack" {}

variables {
  name       = "staging-workers"
  node_count = 3
  flavor     = "g2-8-16"
  network_id = "net-123"
  pool_label = "general"
  ssh_key    = "ops"
}

run "creates_one_instance_per_node" {
  command = plan
  assert {
    condition     = length(openstack_compute_instance_v2.node) == 3
    error_message = "node pool must create exactly node_count instances"
  }
}

run "rejects_bad_names" {
  command = plan
  variables { name = "Bad_Name" }
  expect_failures = [var.name]
}
```

| CI Stage | Command |
|---|---|
| Format | `tofu fmt -check -recursive` |
| Validate | `tofu init -backend=false && tofu validate` in each module and environment |
| Lint | `tflint --recursive` |
| Test | `tofu test` in each module |
| Security | `trivy config tofu/` and `checkov -d tofu/` |
| Plan | `tofu plan` on every PR and summary comment in PR |
| Apply | Only after merge, in `infra-production` environment with 2-person approval |
| Drift | `tofu plan -detailed-exitcode` nightly; exit code 2 ← automatic issue |

---

## 14. Ansible

### 14.1 Purpose

Ansible **configures** the machines that OpenTofu creates: OS hardening, RKE2 (Kubernetes) installation, special node pools (gVisor for Tavan sandbox, GPU for Core `ai`), monitoring agents, and backup of machines outside the cluster. Anything inside the cluster is Argo CD's job, not Ansible's.

### 14.2 Structure

```text
infra/ansible/
├── ansible.cfg
├── requirements.yml
├── inventories/
│   ├── staging/{hosts.yml,group_vars/}
│   └── production/{hosts.yml,group_vars/}
├── playbooks/
│   ├── site.yml
│   ├── k8s.yml
│   └── upgrade-rke2.yml
└── roles/
    ├── base/                 # packages, time sync, sysctl, journald, unattended upgrades
    ├── k8s_prereqs/          # kernel modules, swap off, sysctl for Kubernetes
    ├── gvisor/               # runsc + containerd runtime handler for the sandbox pool
    ├── gpu_node/             # NVIDIA driver + container toolkit
    └── node_exporter/
```

```yaml
# requirements.yml
collections:
  - name: ansible.posix
  - name: community.general
  - name: devsec.hardening
  - name: prometheus.prometheus
roles:
  - name: lablabs.rke2
```

### 14.3 Example Playbook and Role

```yaml
# playbooks/site.yml
- name: Baseline for every node
  hosts: all
  become: true
  roles:
    - role: base
    - role: devsec.hardening.os_hardening
    - role: devsec.hardening.ssh_hardening
    - role: prometheus.prometheus.node_exporter

- name: Kubernetes (RKE2)
  hosts: k8s_servers:k8s_agents
  become: true
  roles:
    - role: k8s_prereqs
    - role: lablabs.rke2
      vars:
        rke2_ha_mode: true
        rke2_cni: [cilium]
        rke2_disable: [rke2-ingress-nginx]      # ingress is Envoy Gateway, installed by Argo CD
        rke2_server_options: ["profile: cis"]

- name: Sandbox pool for untrusted code (Tavan)
  hosts: sandbox
  become: true
  roles: [gvisor]

- name: GPU pool for the ai gateway
  hosts: gpu
  become: true
  roles: [gpu_node]
```

```yaml
# roles/k8s_prereqs/tasks/main.yml
- name: Load kernel modules now and on boot
  community.general.modprobe:
    name: "{{ item }}"
    state: present
    persistent: present
  loop: [overlay, br_netfilter]

- name: Kubernetes networking sysctls
  ansible.posix.sysctl:
    name: "{{ item.key }}"
    value: "{{ item.value }}"
    sysctl_file: /etc/sysctl.d/90-kubernetes.conf
    reload: true
  loop: "{{ k8s_sysctls | dict2items }}"

- name: Disable swap now
  ansible.builtin.command: swapoff -a
  when: ansible_swaptotal_mb | int > 0
  changed_when: true

- name: Disable swap on boot
  ansible.posix.mount:
    path: none
    fstype: swap
    state: absent
```

```yaml
# roles/k8s_prereqs/defaults/main.yml
k8s_sysctls:
  net.bridge.bridge-nf-call-iptables: 1
  net.bridge.bridge-nf-call-ip6tables: 1
  net.ipv4.ip_forward: 1
  fs.inotify.max_user_watches: 524288
```

### 14.4 Ansible Testing

```yaml
# roles/k8s_prereqs/molecule/default/molecule.yml
driver:
  name: docker
platforms:
  - name: ubuntu-2404
    image: docker.io/geerlingguy/docker-ubuntu2404-ansible:latest
    privileged: true
    cgroupns_mode: host
    volumes: ["/sys/fs/cgroup:/sys/fs/cgroup:rw"]
    command: ""
provisioner:
  name: ansible
verifier:
  name: ansible
scenario:
  test_sequence: [dependency, create, prepare, converge, idempotence, verify, destroy]
```

| CI Stage | Command |
|---|---|
| Format | `yamllint .` |
| Lint | `ansible-lint --profile production` |
| Syntax | `ansible-playbook --syntax-check playbooks/*.yml` |
| Roles | `molecule test` for each role (with **idempotence** test: second run makes no changes) |
| Preview | `ansible-playbook -i inventories/staging playbooks