# Direct SQLAlchemy create_all Called in FastAPI Lifespan Startup

**Severity:** High
**Area:** Backend
**Evidence:**
- [apps/api/src/vitrin_api/main.py#L37-L40](file:///c:/Users/Mohammad/.antigravity-profiles/Farhad/home/Desktop/pendings/resana-pack/vitrin/apps/api/src/vitrin_api/main.py#L37-L40):
  ```python
  async with db_manager.engine.begin() as conn:
      await conn.run_sync(Base.metadata.create_all)
  ```

**Description:**
`apps/api/src/vitrin_api/main.py` invokes `Base.metadata.create_all` inside the application startup lifespan handler. In production Kubernetes clusters running multiple replicas of `vitrin-api`, concurrent startup calls to `create_all` create database lock contention, schema race conditions, and bypass Alembic migration version tracking.

**Impact:**
Multiple pod replicas starting simultaneously can collide on table and index creation, potentially corrupting migration state or causing startup crashes. It also masks unapplied or conflicting migrations that should be caught and executed by the pre-sync migration Job.

**Remediation:**
Remove `Base.metadata.create_all` from the FastAPI `lifespan` handler. Rely exclusively on Alembic migrations executed prior to application pod deployment via the Helm `migrate-job.yaml` hook or manual migration commands.

**Related:**
- [deploy/helm/vitrin/templates/migrate-job.yaml](file:///c:/Users/Mohammad/.antigravity-profiles/Farhad/home/Desktop/pendings/resana-pack/vitrin/deploy/helm/vitrin/templates/migrate-job.yaml)
- [docs/rules/engineering-handbook.md §6.4](file:///c:/Users/Mohammad/.antigravity-profiles/Farhad/home/Desktop/pendings/resana-pack/vitrin/docs/rules/engineering-handbook.md)
