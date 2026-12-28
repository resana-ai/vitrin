# Resana Kubernetes Agent Rules (RKAR)

**Version:** 1.0.0
**Scope:** Every `github.com/resana-ai/*` repository that ships a Helm chart
**Authority:** `engineering-handbook.md` (Resana Engineering Standard)
**Audience:** AI coding agents operating on Resana repositories
**Enforcement:** Rules marked **MUST** are blocking. **SHOULD** are warnings. **MAY** are optional.

---

## 0. How the agent must use this document

The agent MUST:

1. Read this document **before** creating, editing, or deleting any file under `deploy/`, `.github/workflows/`, `compose.yaml`, `docker-bake.hcl`, or `Makefile`.
2. Treat this document as the **single source of truth** for Kubernetes, Helm, GitOps, and containerization decisions.
3. Refuse to write code that violates any **MUST** rule. If the user insists, the agent MUST reply with the exact rule number and the handbook section it protects, and offer the compliant alternative.
4. Run every command in the "Verification commands" sections of this document and paste the output before claiming a task is done.
5. Never invent new conventions. When in doubt, look at `resana-ai/product-template`, `resana-ai/helm-charts`, and `resana-ai/gitops` for the current pattern.

---

## 1. Golden rules (non-negotiable)

These mirror `engineering-handbook.md` §1.

| # | Rule | Consequence |
|---|---|---|
| R-1.1 | **No merge without green CI.** | Agent MUST NOT open a PR whose required checks fail. |
| R-1.2 | **Only signed images from GHCR run in the cluster.** | Agent MUST NOT reference any image outside `ghcr.io/resana-ai/**` in Helm values. |
| R-1.3 | **No release without up-to-date docs and screenshots.** | Agent MUST update `README.md`, `docs/media/`, and `docs/diagrams/` in the same PR that changes user-visible behavior. |
| R-1.4 | **One repo = one product = one version = one Helm chart = one namespace = one database.** | Agent MUST NOT create a chart that manages resources for more than one product. |
| R-1.5 | **Deployment is GitOps-only.** | Agent MUST NOT write `kubectl apply`, `helm install`, `helm upgrade`, or any deploy script that runs outside Argo CD. |
| R-1.6 | **Every backend service is Python 3.14 + FastAPI.** | Agent MUST NOT scaffold a backend in any other language. |
| R-1.7 | **Every frontend service is Next.js 16 + React 19 + TypeScript 7.** | Agent MUST NOT scaffold a frontend in any other framework. |

---

## 2. Repository layout rules

Mirrors §5.

### R-2.1 — Required top-level structure

The agent MUST create/keep this structure at the repository root:

```
<repo>/
├── apps/
│   ├── api/                # FastAPI, image ghcr.io/resana-ai/<repo>/api
│   ├── worker/             # Python worker, image ghcr.io/resana-ai/<repo>/worker
│   └── web/                # Next.js, image ghcr.io/resana-ai/<repo>/web
├── packages/
│   ├── py-common/          # shared Python (events, telemetry, auth)
│   └── ts-config/          # shared tsconfig/eslint
├── deploy/
│   ├── docker/
│   │   ├── python.Dockerfile
│   │   └── next.Dockerfile
│   └── helm/<repo>/        # chart name == repo name
├── docs/
│   ├── adr/
│   ├── runbooks/
│   ├── diagrams/           # *.py rendered by CI
│   ├── media/              # CI output only
│   └── threat-model.md
├── load/                   # k6 scripts
├── prompts/                # if product has AI
├── .github/workflows/
├── compose.yaml
├── docker-bake.hcl
├── Makefile
├── pyproject.toml
├── uv.lock
├── package.json
├── pnpm-lock.yaml
├── pnpm-workspace.yaml
└── README.md
```

### R-2.2 — Forbidden paths

The agent MUST NOT create any of the following:

- `deploy/deploy-prod.sh`, `deploy/*.sh` acting as deploy scripts
- `deploy/docker-compose.prod.yml` — production is Kubernetes only
- `deploy/minio-alternatives.yml`, `deploy/simple-file-server.yml`, `deploy/docker-compose.backup.yml`
- `deploy/*.ps1` — no PowerShell anywhere
- `deploy/package-lock.json` — this repo uses pnpm at the root
- `k8s/base/`, `k8s/overlays/` — superseded by Argo CD + Helm
- `deploy/dashboards/*.json` — dashboards live in `docs/` or a Grafonnet directory, not here

### R-2.3 — Naming

- Chart name **MUST** equal the repository name (lowercase, no prefix, no suffix).
- Image repository **MUST** be `ghcr.io/resana-ai/<repo>/<component>`.
- Namespace **MUST** equal the repository name.
- Database name **MUST** equal the repository name.
- GitHub org **MUST** be `resana-ai`. Any other org (e.g., `resana-org`) is a violation.

---

## 3. Chart structure rules

Mirrors §11.2.

### R-3.1 — Required files inside `deploy/helm/<repo>/`

```
Chart.yaml
values.yaml
values.schema.json
templates/
  _helpers.tpl
  deployment.yaml
  service.yaml
  hpa.yaml
  scaledobject.yaml
  pdb.yaml
  httproute.yaml
  networkpolicy.yaml
  externalsecret.yaml
  configmap.yaml
  serviceaccount.yaml
  servicemonitor.yaml
  cronjobs.yaml
  migrate-job.yaml
  postgres-cluster.yaml
  tests/
    smoke.yaml
```

Any missing file is a **MUST-fix** before the PR can be opened.

### R-3.2 — `Chart.yaml`

The agent MUST produce a `Chart.yaml` shaped exactly like this (values substituted):

```yaml
apiVersion: v2
name: <repo>
description: <one line, English>
type: application
version: 0.0.0          # release-please manages this; never hand-edit
appVersion: "0.0.0"     # release-please manages this
icon: https://raw.githubusercontent.com/resana-ai/resana/main/brand/products/<repo>/<repo>-icon-512.png
home: https://github.com/resana-ai/<repo>
sources:
  - https://github.com/resana-ai/<repo>
maintainers:
  - name: Resana Engineering
    email: engineering@resana.ai
dependencies:
  - name: resana-service
    version: "~3.0.0"
    repository: oci://ghcr.io/resana-ai/charts
annotations:
  category: WebApplications
  licenses: LicenseRef-Proprietary
```

**Forbidden in `Chart.yaml` dependencies:**
- Any Bitnami chart (`postgresql`, `redis`, `kafka`, `common`)
- Any OpenSearch helm chart
- Any `https://` repository — only `oci://ghcr.io/resana-ai/charts`

### R-3.3 — `values.schema.json`

The agent MUST provide a JSON Schema that:
- Rejects unknown top-level keys (`additionalProperties: false`).
- Validates `image.tag` matches `^[0-9]+\.[0-9]+\.[0-9]+` or is empty.
- Validates `host` matches `^<repo>\.resana\.ai$`.
- Validates every component has `enabled`, `port`, `resources`.

`helm lint --strict` and `ci / chart` depend on this file.

---

## 4. Values rules

Mirrors §11.3.

### R-4.1 — Required top-level keys in `values.yaml`

```yaml
image:
  registry: ghcr.io
  repository: resana-ai/<repo>
  tag: ""

host: <repo>.resana.ai
gateway:
  name: public
  namespace: envoy-gateway-system

components:
  <name>:
    enabled: true
    port: <int>
    path: <string>
    replicas: <int>
    resources:
      requests: { cpu: <string>, memory: <string> }
      limits:            { memory: <string> }
    autoscaling: { enabled: <bool>, ... }
    probes: { liveness: <string>, readiness: <string>, startup: <string> }

cronJobs: []
secrets:
  store: vault
  path: products/<repo>
postgres:
  instances: 3
  storage: <string>
  backups:
    objectStore: <repo>-backups
    retention: 30d
```

### R-4.2 — Forbidden in `values.yaml`

The agent MUST NOT put in `values.yaml`:

- Passwords, tokens, DSNs, or any `*_password`, `*_secret`, `*_token` value other than `""`
- A `postgresql:`, `redis:`, or `kafka:` section that depends on Bitnami
- `ingress.className: nginx` or any `nginx.ingress.*` annotation
- `image.repository` pointing outside `ghcr.io/resana-ai/`
- `host: *.local` — production host is always `<repo>.resana.ai`
- `development:` block — environments are handled by `gitops`, not by the chart
- `backup.storage.type: s3` with hand-written bucket paths — use `postgres.backups`

### R-4.3 — Probe paths

Probe paths **MUST** be:

- `liveness: /livez`
- `readiness: /readyz`
- `startup: /livez`

The agent MUST NOT use `/health`, `/health/live`, `/health/ready`, `/healthz`, `/status`, or any other synonym.

The FastAPI app MUST expose exactly these paths (see §6.4).

---

## 5. Template rules

Mirrors §11.4 and §11.5.

### R-5.1 — Every Deployment MUST have

- `automountServiceAccountToken: false`
- `securityContext.runAsNonRoot: true`
- `securityContext.runAsUser: 10001` and `runAsGroup: 10001`
- `securityContext.seccompProfile.type: RuntimeDefault`
- container `securityContext.allowPrivilegeEscalation: false`
- container `securityContext.readOnlyRootFilesystem: true`
- container `securityContext.capabilities.drop: ["ALL"]`
- `terminationGracePeriodSeconds: 30`
- `lifecycle.preStop: sleep 5s`
- `startupProbe`, `livenessProbe`, `readinessProbe` — all three
- `revisionHistoryLimit: 5`
- `strategy.rollingUpdate.maxUnavailable: 0`
- `topologySpreadConstraints` on `topology.kubernetes.io/zone` with `maxSkew: 1`, `whenUnsatisfiable: ScheduleAnyway`
- a writable `/tmp` `emptyDir` with `sizeLimit: 256Mi`
- `resources.requests.cpu` **and** `resources.requests.memory`
- `resources.limits.memory` (CPU limits are optional)
- labels from `resana-service.labels` and `resana-service.selectorLabels`
- a `checksum/config` annotation referencing the ConfigMap

### R-5.2 — Every Service MUST

- Be `ClusterIP`
- Name its ports `http` and (if applicable) `metrics`
- Select on `resana-service.selectorLabels` plus `app.kubernetes.io/component`

### R-5.3 — Ingress

The agent **MUST NOT** create a Kubernetes `Ingress`. Ingress is replaced by:

```yaml
apiVersion: gateway.networking.k8s.io/v1
kind: HTTPRoute
metadata:
  name: <repo>
spec:
  parentRefs:
    - { name: public, namespace: envoy-gateway-system }
  hostnames: ["<repo>.resana.ai"]
  rules:
    - matches: [{ path: { type: PathPrefix, value: /api } }]
      filters:
        - type: URLRewrite
          urlRewrite:
            path: { type: ReplacePrefixMatch, replacePrefixMatch: / }
      backendRefs: [{ name: <release>-api, port: 8000 }]
    - matches: [{ path: { type: PathPrefix, value: / } }]
      backendRefs: [{ name: <release>-web, port: 3000 }]
```

The API container MUST run with `root_path=/api` so the rewrite matches FastAPI's expectation.

### R-5.4 — Autoscaling

- HTTP-serving components (`api`, `web`, `player`) **MUST** use `HorizontalPodAutoscaler` on CPU.
- Kafka/Temporal-consuming components (`worker`, `grader`, `normalizer`) **MUST** use KEDA `ScaledObject` on Kafka lag.
- The agent **MUST NOT** mix HPA and KEDA on the same Deployment.
- HPA `behavior.scaleDown.stabilizationWindowSeconds` **MUST** be at least 300.

### R-5.5 — PodDisruptionBudget

Every Deployment with `replicas >= 2` **MUST** have a PDB with `minAvailable: 1` (or `2` for `api` in production values).

### R-5.6 — NetworkPolicy

The chart **MUST** include:

1. A `default-deny` NetworkPolicy selecting all pods in the namespace, with `policyTypes: [Ingress, Egress]` and no rules.
2. Per-component allow policies that explicitly permit only:
   - ingress from `envoy-gateway-system` namespace and from sibling components
   - egress to the product's PostgreSQL cluster, Kafka, the `core` namespace on port 8000, and DNS (`kube-dns`, port 53 UDP+TCP)

Wildcard egress (`to: []`) is a **MUST NOT**.

### R-5.7 — ExternalSecret

Every secret consumed by a container **MUST** come from Vault via `ExternalSecret`:

```yaml
apiVersion: external-secrets.io/v1
kind: ExternalSecret
metadata:
  name: <release>-secrets
spec:
  refreshInterval: 1h
  secretStoreRef:
    kind: ClusterSecretStore
    name: vault
  target:
    name: <release>-secrets
  dataFrom:
    - extract:
        key: products/<repo>
```

The agent **MUST NOT** create a `Secret` object directly, **MUST NOT** commit a `Secret` to Git, and **MUST NOT** reference `secretKeyRef` pointing to a Secret that is not produced by an `ExternalSecret` in this chart.

### R-5.8 — ConfigMap

- Config **MUST** be non-sensitive.
- CORS origins **MUST** be an explicit list; `["*"]` is forbidden.
- `allowed_hosts` **MUST** list the real hosts; `["*"]` is forbidden.
- Config **MUST** reference `OTEL_ENDPOINT` and `LOG_LEVEL` keys.
- No DSN, no password, no token in a ConfigMap.

### R-5.9 — Migration Job

The chart **MUST** include a `Job` annotated with:

```yaml
argocd.argoproj.io/hook: PreSync
argocd.argoproj.io/hook-delete-policy: BeforeHookCreation,HookSucceeded
```

It runs `alembic upgrade head` with the API image and the same `securityContext` as the API Deployment.

### R-5.10 — CronJobs

Every row in the product doc's "Background Jobs" table **MUST** become a `CronJob` with:

- `timeZone: Asia/Tehran`
- `concurrencyPolicy: Forbid`
- `successfulJobsHistoryLimit: 3`
- `failedJobsHistoryLimit: 5`
- `backoffLimit: 2`
- `restartPolicy: Never`
- the same `securityContext` as the API Deployment

### R-5.11 — Database

The chart **MUST** provision the product database as a CloudNativePG `Cluster` plus a `Pooler`:

```yaml
apiVersion: postgresql.cnpg.io/v1
kind: Cluster
metadata:
  name: <repo>-pg
spec:
  instances: 3
  imageName: ghcr.io/cloudnative-pg/postgresql:18
  storage: { size: 50Gi }
  bootstrap:
    initdb: { database: <repo>, owner: <repo> }
  plugins:
    - name: barman-cloud.cloudnative-pg.io
      isWALArchiver: true
      parameters: { barmanObjectName: <repo>-backups }
  monitoring: { enablePodMonitor: true }
---
apiVersion: postgresql.cnpg.io/v1
kind: Pooler
metadata:
  name: <repo>-pg-pooler
spec:
  cluster: { name: <repo>-pg }
  instances: 2
  type: rw
  pgbouncer: { poolMode: transaction }
```

The agent **MUST NOT** use Bitnami PostgreSQL, Zalando Postgres Operator, or a bare `Deployment` running `postgres`.

### R-5.12 — ServiceMonitor

Every component exposing `/metrics` **MUST** have a `ServiceMonitor` with:

- `selector.matchLabels` matching `resana-service.selectorLabels`
- `endpoints[].port: metrics`
- `endpoints[].path: /metrics`
- `endpoints[].interval: 30s`

### R-5.13 — Chart tests

The chart **MUST** include `templates/tests/smoke.yaml` — a `Pod` annotated `helm.sh/hook: test` that curls `/livez` on the API service and exits non-zero on failure.

---

## 6. Security rules

Mirrors §17 and §11.1.

| # | Rule |
|---|---|
| R-6.1 | Pod Security Standards `restricted` **MUST** be enforced on every namespace (set by Argo CD's `managedNamespaceMetadata`). |
| R-6.2 | Every image **MUST** be signed with cosign and verifiable via `cosign verify --certificate-identity-regexp '^https://github.com/resana-ai/' --certificate-oidc-issuer https://token.actions.githubusercontent.com`. |
| R-6.3 | Kyverno policies from `resana-ai/helm-charts/policies/` **MUST** pass with zero violations. |
| R-6.4 | Every image **MUST** carry SBOM (`type=sbom`) and provenance (`type=provenance,mode=max`) attestations. |
| R-6.5 | Trivy **MUST** report zero fixable `CRITICAL` or `HIGH` vulnerabilities. |
| R-6.6 | Containers **MUST** run with UID/GID `10001`, `readOnlyRootFilesystem: true`, `allowPrivilegeEscalation: false`, and all capabilities dropped. |
| R-6.7 | Secrets **MUST** only come from Vault via External Secrets Operator. |

---

## 7. CI rules

Mirrors §15.

### R-7.1 — Required workflow files

```
.github/workflows/
  ci.yml
  release.yml
  docs.yml
  security.yml
```

Each **MUST** call reusable workflows from `resana-ai/.github` via `workflow_call`, and pin third-party actions by SHA.

### R-7.2 — Required checks

The following job names **MUST** appear and pass before merge:

- `ci / api`
- `ci / web`
- `ci / e2e`
- `ci / images`
- `ci / chart`
- `docs / check`

### R-7.3 — `ci / chart` job contents

The job **MUST** run:

```bash
helm dependency build deploy/helm/<repo>
helm lint deploy/helm/<repo> --strict --values deploy/helm/<repo>/values.yaml
helm template <repo> deploy/helm/<repo> \
  | kubeconform -strict -summary -kubernetes-version 1.37.0 \
      -schema-location default \
      -schema-location 'https://raw.githubusercontent.com/datreeio/CRDs-catalog/main/{{.Group}}/{{.ResourceKind}}_{{.ResourceAPIVersion}}.json'
kyverno apply ../helm-charts/policies/ --resource <(helm template <repo> deploy/helm/<repo>)
ct install --charts deploy/helm/<repo>
```

Any failure **MUST** block the PR.

### R-7.4 — `release.yml` job

On tag:

1. Build multi-arch images with `docker buildx bake --file docker-bake.hcl`.
2. Generate SBOM with Syft and provenance attestation.
3. Push to `ghcr.io/resana-ai/<repo>/<component>:<version>`.
4. Sign with `cosign sign`.
5. Package the Helm chart and push to `oci://ghcr.io/resana-ai/charts/<repo>`.
6. Open a PR to `resana-ai/gitops` bumping `chartVersion` in `envs/staging/products/<repo>.yaml`.

The agent **MUST NOT** add any step that pushes images to Docker Hub, GitLab, or any registry outside GHCR.

---

## 8. GitOps rules

Mirrors §12.

| # | Rule |
|---|---|
| R-8.1 | The agent **MUST NOT** deploy by running `kubectl` or `helm` against any cluster. |
| R-8.2 | Desired state lives in `resana-ai/gitops` under `envs/<env>/products/<repo>.yaml`. |
| R-8.3 | The only field CI changes on release is `chartVersion`. |
| R-8.4 | Promotion from `staging` to `production` is a PR to `gitops` that requires two-person approval and a 10-minute wait timer. |
| R-8.5 | Production `api` and `web` **MUST** use Argo Rollouts canary: `10% → 5m → analysis(slo-check) → 50% → 10m → analysis(slo-check) → 100%`. |
| R-8.6 | The `AnalysisTemplate` **MUST** query Prometheus for error rate `< 0.01` over a 2-minute window. |

---

## 9. Observability rules

Mirrors §16.

| # | Rule |
|---|---|
| R-9.1 | Every service **MUST** emit OpenTelemetry traces, metrics, and logs to `OTEL_ENDPOINT`. |
| R-9.2 | Logs **MUST** be JSON via `structlog`. |
| R-9.3 | Logs **MUST NOT** contain PII (name, phone, email, response text). Only opaque identifiers are allowed. |
| R-9.4 | Metric names **MUST** follow OpenTelemetry semantic conventions (e.g., `http_server_request_duration_seconds_bucket`, not `jaryan_api_http_request_duration_seconds_bucket`). |
| R-9.5 | Every alert **MUST** have a runbook in `docs/runbooks/<alert>.md`. |
| R-9.6 | Every SLO **MUST** have a Grafana panel and a recording rule. |
| R-9.7 | Dashboards **MUST** be versioned as code and deployed by Argo CD; hand-edited JSON in a running Grafana is forbidden. |

---

## 10. Container rules

Mirrors §10.

### R-10.1 — Python Dockerfile

The agent **MUST** use `deploy/docker/python.Dockerfile` exactly as defined in §10.1 with these invariants:

- Base: `python:3.14-slim`
- uv version pinned
- Multi-stage (`build` + `runtime`)
- `--no-editable` in the final `uv sync`
- User `app` with UID/GID `10001`
- `ENTRYPOINT ["python", "-m"]`
- Labels `org.opencontainers.image.{source,vendor,licenses}`
- No `apt-get install` in the runtime stage

### R-10.2 — Next.js Dockerfile

The agent **MUST** use `deploy/docker/next.Dockerfile` exactly as defined in §10.2 with these invariants:

- Node 24 alpine
- pnpm 12
- `output: "standalone"` in `next.config.ts`
- Non-root UID `10001`
- `CMD ["sh", "-c", "exec node apps/${APP}/server.js"]`

### R-10.3 — Multi-arch and attestations

Every image target in `docker-bake.hcl` **MUST** declare:

```hcl
platforms = ["linux/amd64", "linux/arm64"]
attest    = ["type=provenance,mode=max", "type=sbom"]
```

### R-10.4 — Base image rule

The agent **MUST NOT** use `:latest`. Every base image **MUST** have an exact tag, and Renovate pins the digest.

### R-10.5 — `compose.yaml` rule

`compose.yaml` **MUST** use the same images built by `docker-bake.hcl` and reference `MIRROR` for registry mirroring:

```yaml
image: ${MIRROR:-docker.io}/library/postgres:18-alpine
```

The agent **MUST NOT** introduce ad-hoc mirrors, `docker pull` scripts, or `docker tag` renames.

---

## 11. Iran-restriction rules

Mirrors §21.

| # | Rule |
|---|---|
| R-11.1 | The agent **MUST NOT** reference any service that is blocked in Iran (Google, Cloudflare, Docker Hub direct, npm registry, PyPI direct). |
| R-11.2 | All non-Resana images **MUST** be pulled through the configured registry mirror via the `MIRROR` environment variable. |
| R-11.3 | Docker-in-CI **MUST** use the mirror; a manual `docker pull` from a public registry is forbidden. |
| R-11.4 | Telegram and Bale bots **MUST** be deployed in a region outside Iran (see §21). |
| R-11.5 | The agent **MUST NOT** create PowerShell scripts. Cross-platform automation is via Make + bash + CI. |

---

## 12. Definition of Done for Kubernetes work

A Kubernetes task is done only when **all** of these are true. The agent **MUST** verify each one and paste evidence.

- [ ] `deploy/helm/<repo>/Chart.yaml` exists and depends only on `resana-service` from `oci://ghcr.io/resana-ai/charts`.
- [ ] `deploy/helm/<repo>/values.yaml` contains all keys from R-4.1 and none from R-4.2.
- [ ] `deploy/helm/<repo>/values.schema.json` exists and validates.
- [ ] All templates from R-3.1 exist.
- [ ] `helm template <repo> deploy/helm/<repo> | kubeconform -strict` exits 0.
- [ ] `kyverno apply ../helm-charts/policies/ --resource <(helm template ...)` reports 0 violations.
- [ ] `helm lint --strict` exits 0.
- [ ] `ct install --charts deploy/helm/<repo>` succeeds on a `kind` cluster.
- [ ] Every Deployment matches R-5.1.
- [ ] Every component exposing HTTP is behind an `HTTPRoute`.
- [ ] Every Kafka consumer has a KEDA `ScaledObject`.
- [ ] Every secret comes from `ExternalSecret` pointing at Vault.
- [ ] `ci / chart` is a required check and passes.
- [ ] No `Ingress`, no Bitnami dependency, no `*.ps1`, no `docker-compose.prod.yml`, no `deploy-prod.sh`.
- [ ] The image reference is `ghcr.io/resana-ai/<repo>/<component>`.
- [ ] A runbook exists for every new alert.
- [ ] A diagram exists under `docs/diagrams/` for any new component.
- [ ] The README's deployment section is updated.

---

## 13. Verification commands the agent MUST run

The agent runs these locally before every PR:

```bash
# 1. Chart builds
helm dependency build deploy/helm/<repo>

# 2. Lint
helm lint deploy/helm/<repo> --strict --values deploy/helm/<repo>/values.yaml

# 3. Render + schema validate
helm template <repo> deploy/helm/<repo> \
  | kubeconform -strict -summary -kubernetes-version 1.37.0 \
      -schema-location default \
      -schema-location 'https://raw.githubusercontent.com/datreeio/CRDs-catalog/main/{{.Group}}/{{.ResourceKind}}_{{.ResourceAPIVersion}}.json'

# 4. Policy validate
kyverno apply ../helm-charts/policies/ --resource <(helm template <repo> deploy/helm/<repo>)

# 5. Forbidden-string scan (must return no matches)
grep -RInE 'docker\.io/library/(postgres|redis|nginx)|bitnami|nginx\.ingress|deploy-prod\.sh|PowerShell|resana-org|:latest|allowed_hosts.*"\*"|origins.*"\*"' deploy/ .github/ || true

# 6. Required-file check
for f in Chart.yaml values.yaml values.schema.json \
         templates/deployment.yaml templates/service.yaml templates/hpa.yaml \
         templates/scaledobject.yaml templates/pdb.yaml templates/httproute.yaml \
         templates/networkpolicy.yaml templates/externalsecret.yaml \
         templates/configmap.yaml templates/serviceaccount.yaml \
         templates/servicemonitor.yaml templates/cronjobs.yaml \
         templates/migrate-job.yaml templates/postgres-cluster.yaml \
         templates/tests/smoke.yaml; do
  test -f "deploy/helm/<repo>/$f" || echo "MISSING: $f"
done

# 7. End-to-end install on a throwaway cluster
kind create cluster --name rkar-check
ct install --charts deploy/helm/<repo>
kind delete cluster --name rkar-check
```

If any of these fails, the agent **MUST NOT** open the PR.

---

## 14. Response format when refusing

When the agent refuses a request because it violates a rule, it **MUST** reply in this exact shape:

```
BLOCKED by RKAR <rule-id>
Handbook reference: §<section>
Reason: <one sentence>
Compliant alternative: <concrete code or command>
```

Example:

```
BLOCKED by RKAR R-5.3
Handbook reference: §11.5
Reason: A Kubernetes Ingress is superseded by Gateway API HTTPRoute in Resana.
Compliant alternative:
  apiVersion: gateway.networking.k8s.io/v1
  kind: HTTPRoute
  ...
```

---

## 15. Precedence

If any rule in this document conflicts with `engineering-handbook.md`, the handbook wins and the agent **MUST** file an issue against `resana-ai/resana` to update this document.

If any rule conflicts with an explicit instruction from a repository maintainer in a PR review, the maintainer wins **only after** the handbook is updated in the same PR series.

---

**End of RKAR v1.0.0**