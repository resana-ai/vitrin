# Deploying Vitrin

For short writing tasks, Vitrin normally requests JSON. If the Core fast route supports function output, `VITRIN_AI_TYPED_OUTPUT=1` or Helm `typedAiOutput: true` opts the API and worker into a constrained response format. Try it on synthetic text first. The return value contains only the proposed text, structured résumé or factual verdict. Vitrin validates this value locally without executing a function. It will reject truncated, malformed or conflicting responses. The independent factual checks and user approvals still apply. Leave this option off for routes without function support. To roll back, remove the setting and restart the API and worker.

Argo CD deploys `deploy/helm/vitrin`. The chart runs the web app, the API, the relay, the consumer and an hourly housekeeping job. The migration job runs once per release, after the settings and the database and before the programs.

- **Secrets**: the Vault path `products/vitrin` holds `DATABASE_URL`, `CORE_CLIENT_SECRET` and `SESSION_SECRET` (at least 32 characters). A new `CORE_CLIENT_SECRET` closes nothing, but people who opened a link with a password give it again.
- **Values to set per environment**: `core`, `kafka`, `partners` and `image.tag`.
- **Settings are checked at the start**: with `ENVIRONMENT=production` each program stops at once and names every setting that is missing, local or an example ("Not fit for production, set: ...").
- **Health**: `/livez` and `/readyz` on the API, `/api/healthz` on the web app. The API gives no metrics; look at the gateway's.
- **Core registration.** Set `VITRIN_WEB_URL` and `VITRIN_API_URL` to the web and API addresses. Keep `deploy/resana/product.yaml`, its registered copy and Core aligned. The default server exposes the approved 76-tool manifest, subject to the signed-in person's own grants. Compare the live tool list to the manifest after a registry refresh.
- **Limited tools during rollback.** Setting `VITRIN_EXTENDED_MCP=false` explicitly limits the server to its original ten handlers. Refresh Core discovery when switching. Existing grants never authorize an action when its handler is absent. Restore the default only with the matching registration and verify the tool list.

## On one server

`compose.production.yaml` runs the same programs. PostgreSQL 17 or later, Kafka, Core and the TLS proxy are outside it, on the network `resana-production`. The proxy sends the public address to `vitrin-web:3000`, and `/v1` and `/mcp` to `vitrin-api:9320`. It must limit requests per address and allow bodies of 51 MB, the largest LinkedIn export.

Fill in the last part of `.env.example` in a copy named `.env`, then:

```bash
docker compose -f compose.production.yaml up --detach
docker compose -f compose.production.yaml ps
```

## Backup and restore

PostgreSQL holds résumés, facts, photos, links and pages. The files people exported are in Core.

1. Helm: CloudNativePG writes backups to `postgres.backups.objectStore`, kept 30 days. Compose: each day `pg_dump --format=custom --file=vitrin.dump "$URL"`, where `URL` starts with `postgresql://`, and copy the file to another place.
2. Restore into an empty database: `pg_restore --no-owner --dbname="$URL" vitrin.dump`, or a new CloudNativePG cluster that recovers from the store.
3. Run the migration, start the API, and open a résumé and a public page.
4. Requests to erase a person that came after the backup must be repeated: Core keeps them. Links closed after the backup are open again until they expire: close them.

Try a restore before the first release. It has not been tried yet.

## Email permissions and release checks

Apply migration `e832b04b2dd1` before updating the API. New receipts bind a retry to its original version, recipient, reply address, message, subject, download option, language and password using a keyed fingerprint. The receipt stores neither the message nor the password. Existing receipts stay readable. A retry from before the migration or a client secret rotation requires a fresh review. Verify the earlier receipt in Sent emails before sending again. A downgrade removes those fingerprints.

Vitrin sends reviewed résumés through Core. Both current Vitrin manifests omit the service permissions for this feature. An owner needs to approve `core.messages:write` for `POST /platform/v1/messages` and `core.messages:read` for `GET /platform/v1/messages/{message_id}` on the `vitrin-api` client. Keep these permissions off user, browser and agent tokens. The decision to enable additional MCP tools is separate. Without email permission, a failed handoff closes its link and the page suggests making a share link.

After approval and a fresh service token, use a controlled mailbox. Review a version, change the résumé in a second tab and send once. Check that the email contains a link to the reviewed version, the separate password stays out of the message, and the same sending ID cannot trigger another delivery. Check Core's message status and revoke the link. Reload the guest page and try a fresh download. Both must fail after revocation. Copies already downloaded remain with the recipient.

## Going back to the version before

1. Take a backup.
2. Set the image tag of the version before. Migrations after `a1c4e7f20b35` only add tables and columns, so versions made after it keep working on a newer database. `a1c4e7f20b35` itself cannot be undone without the backup: it removes the old tenant and file columns, marks earlier exports as lost and closes public pages that were open.
3. Do not run `alembic downgrade` unless the older version does not start: it removes the new columns with what people wrote in them.
