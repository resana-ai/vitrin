# Vitrin · Create a private résumé

[README](../README.md) · [Interactive guide](explore.html) · [API and tools](../apps/web/public/reference/index.html) · [Agent permissions](agent-actions.md)

Build a résumé from verified facts, adapt a copy to an opening and control which version other people can see.

> **راهنمای فارسی**
> سوابق را بررسی کنید، برای هر موقعیت نسخه‌ای از رزومه بسازید و دسترسی به پیوند انتشار را مدیریت کنید. فایل [راهنمای تعاملی](explore.html) را از پوشهٔ پروژه در مرورگر باز کنید و «فارسی» را انتخاب کنید.

## Install for development

Start Resana Core on `http://localhost:8080`. Register [the product manifest](../deploy/resana/product.yaml) with the web callback `http://localhost:3320/api/auth/callback`. Keep the public issuer identical in the API and browser. From inside a container, use an internal address that actually reaches Core. The default Compose path uses the Docker host gateway.

Use Docker with Compose v2 and Make. From the root of this repository, make an environment file without replacing an existing one.

```sh
test -f .env || cp .env.example .env
```

Set `CORE_CLIENT_SECRET` to the credential for `vitrin-api`. Use a new, random `SESSION_SECRET` of at least 32 characters. Keep both values private. The [environment example](../.env.example) names the rest.

Use distinct values for `POSTGRES_PASSWORD` and `SESSION_SECRET`. A URL-safe random password avoids breaking database URL parsing. The development defaults publish the database on 5435, Kafka on 9095 and its admin endpoint on 9645. Override `VITRIN_POSTGRES_PORT`, `VITRIN_KAFKA_PORT` and `VITRIN_ADMIN_PORT` if necessary. The database container still uses its ordinary internal port 5432. Keep `CORE_DOCKER_URL` reachable from the containers. For host processes use a `DATABASE_URL` with the actual database port and password and set `CORE_API_URL` to the host address.

The migration needs PostgreSQL with `pg_trgm` available. Reviewing and exporting a résumé does not establish that public sharing or a remote import is configured. Test each one against a private account before sharing a real résumé.

```sh
make dev
```

In a second terminal run `docker compose ps`. Open [the English app](http://localhost:3320/en) or [the Persian app](http://localhost:3320/fa). The API listens on port `9320`. [API readiness](http://localhost:9320/readyz) should report success before sign-in. For a temporary stop use `docker compose stop` to keep your data.

## Share a tailored résumé without changing the original

1. Create a private résumé and add one job and one project. Specify dates and what you did. Keep an untouched copy for comparison.
2. Review extracted or suggested facts individually. Remove any claim you cannot support. A proposed rewrite is still a draft.
3. Create a version for one opening. Verify employers, dates, numbers and language direction in its preview, then export that version.
4. Share only the reviewed version. Open the link in a second browser profile, revoke it, and check that a fresh visitor can no longer read it.

<details>
<summary>See the dark-mode interface</summary>

![Vitrin résumé builder and bilingual publishing options in dark mode](images/resana-dark.png)

</details>

## System design

```mermaid
flowchart LR
    Owner["Résumé owner"] --> Web["Web · 3320"]
    Web --> API["Vitrin API · 9320"]
    API --> Account["Core identity"]
    API --> Store[("Facts, versions and share grants")]
    Store --> Work["Import and writing jobs"]
    Work --> Core["Core files and AI"]
    Work --> Review["Owner review"]
    Review --> Store
    Reader["Visitor with link"] --> Public["Published version"]
    Public -->|Check grant| API
```

Drafts, facts and share grants belong to the résumé owner. Workers prepare proposed changes separately from the published page. A new version needs its own review. Treat the export as a copy the recipient can keep even after the original sharing link is closed.

## Connect to Core

Read [the registration](../deploy/resana/product.yaml) to check the browser callback, API audience, tools, scopes and events. The web origin, the service URL seen by Core and the Core URL seen by the service are separate settings. Verify every URL from the process that uses it. A server running inside a container resolves `localhost` to itself.

Check sharing and imports independently. A résumé can stay private even when an account has authorized another product. An import must be reviewed before a new fact is represented as verified.

## Follow a request

Open [the local walkthrough](explore.html) from the checkout. Choose **System design** to inspect the sign-in, API, storage and agent boundaries. In **Reference**, select a category, then press `/` to search. Follow a result to inspect its exact parameters and response. A listed operation can require an active installation, a particular role or separate provider configuration.

| Observation | First check |
| --- | --- |
| The app opens but sign-in returns to the wrong place | Compare the public issuer and exact callback with [the registration](../deploy/resana/product.yaml). Check the port and scheme. |
| A record is missing | Check the owning account, workspace, date range, status filters and visibility. Confirm the same user can open the original record. |
| The assistant cannot perform a task | Check the [action policy](agent-actions.md), enabled tools and granted scopes. Preserve the draft if a provider is unavailable. |
| A response was interrupted | Reopen the record to check its status. Compare the action and receipt before repeating anything that can create a second request. |

## Related guides

- [Web behavior](web.md)
- [Background work](runbooks/open-work.md)
- [Deployment](runbooks/deployment.md)
