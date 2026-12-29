# Fact Ledger and Resume Models Lack Schema-Level Partitioning

**Severity:** Low
**Area:** DB
**Evidence:**
- [apps/api/alembic/versions/26782701abba_initial.py#L23-L50](file:///c:/Users/Mohammad/.antigravity-profiles/Farhad/home/Desktop/pendings/resana-pack/vitrin/apps/api/alembic/versions/26782701abba_initial.py#L23-L50): Tables `facts`, `resumes`, `variants`, `glossary_terms` created directly in the `public` schema
- [apps/api/src/vitrin_api/models/fact.py](file:///c:/Users/Mohammad/.antigravity-profiles/Farhad/home/Desktop/pendings/resana-pack/vitrin/apps/api/src/vitrin_api/models/fact.py) and [apps/api/src/vitrin_api/models/resume.py](file:///c:/Users/Mohammad/.antigravity-profiles/Farhad/home/Desktop/pendings/resana-pack/vitrin/apps/api/src/vitrin_api/models/resume.py): Standard SQLAlchemy model definitions with `tenant_id` columns

**Description:**
Handbook §6.4 details multi-tenant isolation patterns for Resana microservices. In Vitrin, while `tenant_id` and `owner_id` columns exist on all entity tables, data resides in an unpartitioned default `public` schema with basic indexes. PostgreSQL 18 Row-Level Security (RLS) policies are not enabled, leaving tenant data isolation reliant solely on application-level filtering in SQLAlchemy queries.

**Impact:**
A bug or missed filter clause in a REST API query could inadvertently expose one tenant's or candidate's Fact Ledger items or resume variants to another user.

**Remediation:**
Evaluate implementing PostgreSQL Row-Level Security (RLS) policies on `facts` and `resumes` keyed by `current_setting('app.current_tenant_id')`, or ensure strict repository-level abstraction with mandatory tenant scoping on every database session.

**Related:**
- [docs/rules/engineering-handbook.md §6.4](file:///c:/Users/Mohammad/.antigravity-profiles/Farhad/home/Desktop/pendings/resana-pack/vitrin/docs/rules/engineering-handbook.md)
