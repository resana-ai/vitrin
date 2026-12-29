# Developing Vitrin

[Product overview](README.md) · [Installation](docs/guide/en/deployment.md) · [API and tool inventory](docs/guide/en/interfaces.md)

## What it does

A person keeps their career facts, writes a résumé in Persian and English, matches it to a job, and gives it to others as a file, a link or a page.

| Part | What it covers |
|---|---|
| Résumés | Editor that saves itself, designs with a page preview, versions, trash for 30 days, a rule-based check and one by kind of work, questions about results, help to reach one page |
| Facts | Added by hand or read from a résumé file, a LinkedIn export, public GitHub projects or text; each one is confirmed by the person |
| Match a job | Which requirements are covered, a copy of the résumé for that job, suggested sentences; later changes in the main résumé are offered to the copy |
| Cover letters | Written from the résumé and the job; the person edits it, saves it and takes it as a PDF in the résumé's design |
| Files | PDF, Word, text, Markdown, JSON Resume, LaTeX source, pictures of the pages, a Vitrin file for backup, and one ZIP for a job. JSON Resume and Vitrin files can be read back |
| Links | Open for 1, 7 or 30 days, up to three at once, closed at any time; own address, password, QR code, visit count, contact details on or off, comments from readers |
| E-mail | Sent through Core after the whole message was shown, at most 10 a day |
| Next steps | One to four, by rules from the person's own records; no model is asked |
| Page | A public page at `/p/<address>` with messages and badges |

Writing help uses only confirmed facts and the text of the résumé. A sentence with a number, name or claim that is not there is rejected, and nothing suggested enters a résumé until the person accepts it.

## With the other products

| Product | What happens | Needs |
| --- | --- | --- |
| Jaryan | `/tailor?job=<id>` compares a résumé with a tracked job; the file's event names the job. | `JARYAN_API_URL` |
| Masir | A finished step of the learning plan waits under "My facts" until the person adds its skills or puts it away. | Kafka, `MASIR_API_URL` for the skills' names |
| Jooya | A PDF or Word file goes there through a hand-off in Core, after a confirmation here and another there. | `core.handoffs:write`, Jooya registered in Core |
| Tik, Tavan | Credentials and badges can be shown on the public page or added to a résumé's certificates, one by one. | Kafka |

The events Vitrin publishes and reads are described in `contracts/events`. Nothing from Tajrobe is read or shown.

Known limits: job links are not read (the text is pasted, or the job is opened from Jaryan), and a LinkedIn profile is read from its export file, not from its address.

## Architecture

```
browser ── web (Next.js, :3320) ── api (FastAPI, :9320) ── PostgreSQL
                │                    │
                └── Resana Core ─────┘   sign-in, AI, files, documents, messages, approvals
                                     │
                                   Kafka  relay out, consumer in
```

| Directory | What it is |
|---|---|
| [`apps/web`](apps/web) | The web app, including public pages and shared résumés |
| [`apps/api`](apps/api) | REST API, MCP server at `/mcp/` with [the registered tools](docs/guide/en/interfaces.md), relay, consumer, housekeeping |
| [`apps/ai`](apps/ai) | Library: fact check of suggestions, rewriting, matching, scoring, translation |
| [`apps/import`](apps/import) | Library: reading résumé text and LinkedIn exports |
| [`packages/py-common`](packages/py-common) | Database session, outbox and problem+json errors |
| [`packages/ui`](packages/ui) | Shared components, fonts and drawings (copied from `@resana/ui`) |

Vitrin holds no model key and stores no files itself; both belong to Resana Core.

---

## Brand identity and assets

The Vitrin identity embodies the Resana design philosophy: **modular elements that together create a unified, purposeful form**. The mark depicts a stylized vertical showcase card framing a candidate's portrait:

- **Head Module:** Copper (`#FF9A4D`), highlighting candidate agency and talent.
- **Body & Base Module:** Sky Blue (`#38BDF8`), signifying opportunities and employer connectivity.
- **Card Frame:** Spectrum gradient (`#FF9A4D` → `#FF5C47` → `#8B5CF6` → `#38BDF8`).

All official vector and raster brand files are self-contained within [`brand/`](brand/):

| File | Format | Preview / Role |
|---|---|---|
| [`brand/vitrin-icon.svg`](brand/vitrin-icon.svg) | SVG | Primary avatar and application icon on dark canvas. |
| [`brand/vitrin-icon-512.png`](brand/vitrin-icon-512.png) | PNG (512×512) | High-resolution bitmap icon for favicons and web manifests. |
| [`brand/vitrin-mark.svg`](brand/vitrin-mark.svg) | SVG | Standalone vector mark without background. |
| [`brand/vitrin-logo.svg`](brand/vitrin-logo.svg) | SVG | English horizontal logo for light backgrounds. |
| [`brand/vitrin-logo-on-dark.svg`](brand/vitrin-logo-on-dark.svg) | SVG | English horizontal logo for dark backgrounds. |

> Detailed usage specifications, spacing guidelines, and color values are documented in [`brand/README.md`](brand/README.md).

---

## Run it

The résumé directory uses a PostgreSQL `pg_trgm` index on normalized labels and job names.
The migration enables this extension. On a managed database with a restricted migration
role, provision `pg_trgm` first. Building the index can briefly block edits on an existing database.

Needs Docker, or Python 3.12+ with [uv](https://docs.astral.sh/uv/) and Node.js 24 with [pnpm](https://pnpm.io/) 10+. Resana Core must be running, with Vitrin registered from [`deploy/resana/product.yaml`](deploy/resana/product.yaml).

```bash
test -f .env || cp .env.example .env    # POSTGRES_PASSWORD, CORE_CLIENT_SECRET and SESSION_SECRET
make dev                # http://localhost:3320
```

The [development setup](docs/getting-started.md) separates container discovery from the browser issuer.
Vitrin publishes PostgreSQL on 5435 and Kafka on 9095 by default. If you have a previous local
configuration, review the new port and `CORE_DOCKER_URL` settings before reusing it.

To run without Docker, configure host-accessible database and broker URLs, then use separate terminals.

```bash
uv sync --locked --all-packages && pnpm install --frozen-lockfile
# Export the backend settings in service shells. Keep service credentials out of the web shell.
(cd apps/api && uv run alembic upgrade head)
uv run python -m vitrin_api               # API on :9320
uv run python -m vitrin_api.relay         # outbox to Kafka
uv run python -m vitrin_api.consumer      # events from Core, Tik, Tavan and Masir
uv run python -m vitrin_api.housekeeping  # hourly: waiting imports, retention
# In the web shell, supply the web session settings and Core issuer
PORT=3320 pnpm dev
```

## Check it

```bash
TEST_DATABASE_URL=postgresql+asyncpg://… uv run pytest   # an empty database
uv run ruff check .
pnpm lint && pnpm typecheck && pnpm test && pnpm build
```

The browser journeys need a running Core: [docs/web.md](docs/web.md).

## Deploy

The Helm chart is in [`deploy/helm/vitrin`](deploy/helm/vitrin). `/mcp` and `/v1` go to the API and everything else to the web app. Secrets come from Vault through an `ExternalSecret`: the database address, `CORE_CLIENT_SECRET` and `SESSION_SECRET`. On one server, [`compose.production.yaml`](compose.production.yaml) runs the same programs.

With `ENVIRONMENT=production` every program refuses to start on settings that are missing, local or an example, and names them. Steps, backup, restore and going back: [docs/runbooks/deployment.md](docs/runbooks/deployment.md).

## Documentation

- [Web app](docs/web.md)
- [Runbooks](docs/runbooks)
- [Engineering handbook](docs/rules/engineering-handbook.md) and [Kubernetes rules](docs/rules/resana-kubernetese-agent-rules.md), shared by all Resana products
- [`specs/`](specs) and [`issues/`](issues) are the earlier plans and audit, kept as history

---

## License

Proprietary © [Resana AI](https://github.com/resana-ai). All rights reserved.
