# Stale Duplicate docker-compose.yml with Outdated Dependency Versions

**Severity:** Low
**Area:** Infra
**Evidence:**
- [docker-compose.yml#L3, L20, L31](file:///c:/Users/Mohammad/.antigravity-profiles/Farhad/home/Desktop/pendings/resana-pack/vitrin/docker-compose.yml#L3): Uses `postgres:16-alpine`, `valkey/valkey:8-alpine`, and `apache/kafka:3.7.0`
- [compose.yaml#L78, L92, L100](file:///c:/Users/Mohammad/.antigravity-profiles/Farhad/home/Desktop/pendings/resana-pack/vitrin/compose.yaml#L78): Uses `postgres:18-alpine`, `valkey/valkey:9-alpine`, and `redpanda:v24.2.14`

**Description:**
The repository maintains two competing Compose configuration files in the root directory: `compose.yaml` (canonical Compose v2 format aligned with Resana handbook standards) and `docker-compose.yml` (legacy format with outdated dependency versions including Postgres 16 instead of 18, Valkey 8 instead of 9, and Apache Kafka instead of Redpanda).

**Impact:**
Running `docker compose up` without specifying `-f compose.yaml` defaults to `compose.yaml` in modern Docker, but older Docker Compose CLI versions or scripts may pick up `docker-compose.yml`, causing developers to run mismatched major versions of Postgres and message streaming components.

**Remediation:**
Remove `docker-compose.yml` or replace it with a symlink/pointer to `compose.yaml`. Ensure all documentation and developer scripts reference `compose.yaml`.

**Related:**
- [docs/rules/engineering-handbook.md §10.2](file:///c:/Users/Mohammad/.antigravity-profiles/Farhad/home/Desktop/pendings/resana-pack/vitrin/docs/rules/engineering-handbook.md)
