# The web app

`apps/web` is the only web app: the signed-in product, the public pages (`/p/<address>`) and shared résumés (`/r/<token>`). Next.js 16, React 19, Tailwind 4, with components, fonts and drawings from `packages/ui` (`@resana/ui`, copied from its own repository; do not edit it here).

## How it works

- People sign in on Resana Core (OIDC with PKCE). Tokens stay in httpOnly cookies; the server calls `vitrin-api` with them. Browser code never sees a token and never calls the API.
- Pages read in server components (`lib/api/raw.ts`). Changes go through server actions (`lib/mutations.ts`), which return a result the form shows. Uploads and downloads have route handlers under `app/api`.
- The editor sends JSON Patch steps with the revision it started from. If somebody else saved first, the person chooses which version to keep.
- Text from a model is shown as a suggestion. It enters a résumé only when the person accepts that one suggestion.
- Texts are in `src/i18n/messages/fa.json` and `en.json`, with the same keys. Persian is the default and has no prefix in the address; English is under `/en`.
- Colours come from the tokens of `@resana/ui`. Dark is the default. A published page keeps the colours its owner chose.

## Generated files

| File | Command |
|---|---|
| `apps/api/openapi.json` | from `vitrin_api.main:app.openapi()` |
| `apps/web/src/lib/api/schema.d.ts` | `pnpm --filter ./apps/web api:types` |
| `public/reference/catalog.js`, `feature-chapters.ts` | `make reference`, from `scripts/guides.json`, the manifest and the OpenAPI file |

## Settings

Listed in `.env.example`; validated in `src/lib/env.ts`. `OIDC_ISSUER` is Core as the server reaches it, `OIDC_PUBLIC_ISSUER` as the browser does. The redirect address registered in Core is `<APP_URL>/api/auth/callback`.

## Tests

`pnpm lint`, `pnpm typecheck` and `pnpm test` need nothing else. The journeys in `apps/web/e2e` need a running Core, Mailpit, `vitrin-api` and this app, because people really sign up:

```bash
CORE_URL=http://localhost:8080 MAILPIT_URL=http://localhost:8025 pnpm test:e2e
```

- `tour`: every page in Persian, English, on a phone and in light mode.
- `journey`: the main work from an empty account to deleting it.
- `ai`: draft, job match and letter. Core needs a model.
- `scenario`: a LinkedIn export becomes a résumé, is designed, exported, sent by link and e-mail, opened and closed.
- `copies`: a copy for a job and its base, next steps, questions about results, lines kept off the page, the file for a job.
- `staff`: the staff console. Set `STAFF_EMAIL` and `STAFF_PASSWORD` to an account Core knows as staff.

`SHOTS=<folder>` keeps a picture of every page; `FILES=<folder>` keeps the exported files.
