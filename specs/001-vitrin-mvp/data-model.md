# Vitrin (ویترین) Data Model Specification

This document details the relational entities, constraints, JSONB schemas, and state transitions governing persistence in `resana-ai/vitrin`. All tables reside in PostgreSQL 18 under the single ownership of `apps/api` and enforce Row-Level Security (RLS) on `tenant_id`.

---

## 1. Relational Entities & Schema Definitions

### 1.1 Core Résumé Entities

#### `resumes`
The parent container for a master résumé or a derived job-tailored variant.

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | `UUID` | PK, default `gen_random_uuid()` | Unique identifier |
| `tenant_id` | `UUID` | NOT NULL, Indexed | Organization or user tenant boundary (RLS) |
| `owner_id` | `UUID` | NOT NULL, Indexed | Resana user ID |
| `kind` | `VARCHAR(20)` | NOT NULL, CHECK in (`master`, `variant`) | Master résumé or tailored variant |
| `parent_id` | `UUID` | FK -> `resumes(id)` ON DELETE SET NULL, Nullable | Parent master résumé if this is a variant |
| `title` | `VARCHAR(255)` | NOT NULL | Internal display title |
| `languages` | `TEXT[]` | NOT NULL, DEFAULT `ARRAY['fa','en']` | Active language representations |
| `template_id` | `VARCHAR(100)` | NOT NULL, DEFAULT `'ats_classic_v1'` | Selected presentation template |
| `target_job` | `JSONB` | Nullable | Job metadata `{source, ref, snapshot_hash}` |
| `current_version_id` | `UUID` | Nullable, Indexed | Points to active `resume_versions(id)` |
| `label` | `VARCHAR(100)` | Nullable | User-defined tag or label |
| `version` | `INTEGER` | NOT NULL, DEFAULT 1 | Optimistic concurrency locking version |
| `archived_at` | `TIMESTAMPTZ` | Nullable | Soft archive timestamp |
| `deleted_at` | `TIMESTAMPTZ` | Nullable | Soft deletion timestamp |
| `created_at` | `TIMESTAMPTZ` | NOT NULL, DEFAULT `NOW()` | Creation timestamp |
| `updated_at` | `TIMESTAMPTZ` | NOT NULL, DEFAULT `NOW()` | Last modification timestamp |

#### `resume_versions`
Immutable snapshot of résumé contents following each manual edit or accepted suggestion.

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | `UUID` | PK, default `gen_random_uuid()` | Unique version identifier |
| `resume_id` | `UUID` | NOT NULL, FK -> `resumes(id)` ON DELETE CASCADE | Parent résumé record |
| `version_no` | `INTEGER` | NOT NULL | Sequential version index per résumé |
| `content` | `JSONB` | NOT NULL | Full payload conforming to `resume.v1` schema |
| `created_by` | `VARCHAR(30)` | NOT NULL, CHECK in (`user`, `import`, `ai_accepted`, `mcp`) | Mutation originator |
| `label` | `VARCHAR(100)` | Nullable | Milestone snapshot label |
| `created_at` | `TIMESTAMPTZ` | NOT NULL, DEFAULT `NOW()` | Snapshot timestamp |

*Index: `UNIQUE(resume_id, version_no)`*

---

### 1.2 Fact Ledger & Provenance Entities

#### `facts`
Atomic verifiable career facts that form the immutable foundation for Fact Lock.

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | `UUID` | PK, default `gen_random_uuid()` | Unique fact identifier |
| `tenant_id` | `UUID` | NOT NULL, Indexed | Tenant boundary (RLS) |
| `owner_id` | `UUID` | NOT NULL, Indexed | User owner |
| `type` | `VARCHAR(50)` | NOT NULL, CHECK in (`employment`, `education`, `project`, `skill`, `metric`, `certificate`, `language`, `award`) | Domain category |
| `payload` | `JSONB` | NOT NULL | Structured attributes (employer, degree, start/end dates, metrics) |
| `provenance` | `VARCHAR(50)` | NOT NULL, CHECK in (`manual`, `cv_import`, `linkedin_export`, `github`, `profile_sync`, `user_answer`) | Origin of the fact |
| `evidence_ref` | `TEXT` | Nullable | Link, commit URL, or source document reference |
| `status` | `VARCHAR(20)` | NOT NULL, DEFAULT `'pending'`, CHECK in (`confirmed`, `pending`, `rejected`) | Verification state |
| `confirmed_at` | `TIMESTAMPTZ` | Nullable | Confirmation timestamp |
| `created_at` | `TIMESTAMPTZ` | NOT NULL, DEFAULT `NOW()` | Record creation |
| `updated_at` | `TIMESTAMPTZ` | NOT NULL, DEFAULT `NOW()` | Record update |

#### `fact_usage`
Reverse projection mapping facts to their active locations in résumés, letters, or pages.

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | `UUID` | PK, default `gen_random_uuid()` | Unique identifier |
| `fact_id` | `UUID` | NOT NULL, FK -> `facts(id)` ON DELETE CASCADE | Associated fact |
| `target_kind` | `VARCHAR(30)` | NOT NULL, CHECK in (`resume_version`, `cover_letter`, `page`) | Target resource type |
| `target_id` | `UUID` | NOT NULL, Indexed | Foreign ID of target resource |
| `path` | `VARCHAR(255)` | NOT NULL | JSON Pointer to the exact attribute |
| `created_at` | `TIMESTAMPTZ` | NOT NULL, DEFAULT `NOW()` | Usage link creation |

*Index: `INDEX(fact_id, target_kind, target_id)`*

---

### 1.3 Data Import & GitHub Analysis

#### `import_tasks`
Tracks asynchronous document and archive ingestion workflows.

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | `UUID` | PK, default `gen_random_uuid()` | Unique task ID |
| `tenant_id` | `UUID` | NOT NULL, Indexed | Tenant boundary (RLS) |
| `owner_id` | `UUID` | NOT NULL, Indexed | User owner |
| `kind` | `VARCHAR(30)` | NOT NULL, CHECK in (`cv_file`, `text`, `linkedin_export`, `github`, `profile`) | Import source |
| `file_id` | `VARCHAR(100)` | Nullable | File identifier in Core `files` |
| `status` | `VARCHAR(30)` | NOT NULL, DEFAULT `'uploaded'`, CHECK in (`uploaded`, `scanning`, `parsing`, `ready`, `applied`, `discarded`, `failed`) | Lifecycle state |
| `extraction` | `JSONB` | Nullable | Parsed candidate facts |
| `conflicts` | `JSONB` | Nullable | Discrepancies between imported sources |
| `purged_at` | `TIMESTAMPTZ` | Nullable | Timestamp when raw files/ZIPs were permanently purged |
| `created_at` | `TIMESTAMPTZ` | NOT NULL, DEFAULT `NOW()` | Ingestion start |
| `updated_at` | `TIMESTAMPTZ` | NOT NULL, DEFAULT `NOW()` | Last state transition |

#### `repo_insights`
Stores structural analysis of the user's selected GitHub repositories.

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | `UUID` | PK, default `gen_random_uuid()` | Unique identifier |
| `import_id` | `UUID` | NOT NULL, FK -> `import_tasks(id)` ON DELETE CASCADE | Associated import |
| `repo` | `VARCHAR(255)` | NOT NULL | `owner/repository` slug |
| `visibility` | `VARCHAR(20)` | NOT NULL, CHECK in (`public`, `private`) | Repository visibility |
| `languages` | `TEXT[]` | NOT NULL | Primary languages detected |
| `stack` | `TEXT[]` | NOT NULL | Detected dependencies and frameworks |
| `own_commits` | `INTEGER` | NOT NULL, DEFAULT 0 | Count of commits authored by user |
| `summary_draft` | `JSONB` | NOT NULL | Draft bilingual summary `{fa, en}` |
| `evidence_urls` | `TEXT[]` | NOT NULL | Deep links to key files and commits |
| `accepted` | `BOOLEAN` | NOT NULL, DEFAULT FALSE | Whether candidate accepted into facts |

---

### 1.4 AI Quality, Tailoring & Suggestions

#### `analyses`
ATS readability and quality scoring audits performed on a specific résumé version.

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | `UUID` | PK, default `gen_random_uuid()` | Unique analysis identifier |
| `version_id` | `UUID` | NOT NULL, FK -> `resume_versions(id)` ON DELETE CASCADE | Evaluated version |
| `rubric_version` | `VARCHAR(50)` | NOT NULL | Heuristic rule version (`ats_v1`) |
| `score` | `INTEGER` | NOT NULL, CHECK (score BETWEEN 0 AND 100) | Overall quality score |
| `category_scores`| `JSONB` | NOT NULL | Axis breakdown (`ats`, `impact`, `completeness`, `consistency`, `length`, `language`) |
| `findings` | `JSONB` | NOT NULL | Array of actionable findings `{code, severity, path, message, fix}` |
| `created_at` | `TIMESTAMPTZ` | NOT NULL, DEFAULT `NOW()` | Audit execution timestamp |

#### `suggestions`
AI-generated improvements with strict Fact-Lock provenance and review tracking.

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | `UUID` | PK, default `gen_random_uuid()` | Suggestion ID |
| `version_id` | `UUID` | NOT NULL, FK -> `resume_versions(id)` ON DELETE CASCADE | Target version |
| `path` | `VARCHAR(255)` | NOT NULL | JSON Pointer to targeted field |
| `kind` | `VARCHAR(30)` | NOT NULL, CHECK in (`rewrite`, `translate`, `tailor`, `question`) | Operation kind |
| `before` | `JSONB` | NOT NULL | Original field content |
| `after` | `JSONB` | NOT NULL | Proposed replacement content |
| `rationale` | `TEXT` | NOT NULL | Explanation of improvement |
| `fact_refs` | `UUID[]` | NOT NULL | Foreign references to `facts(id)` |
| `status` | `VARCHAR(20)` | NOT NULL, DEFAULT `'pending'`, CHECK in (`pending`, `accepted`, `edited`, `rejected`, `stale`, `blocked`) | Review state |
| `prompt_id` | `VARCHAR(100)` | NOT NULL | Canonical prompt identifier (e.g. `prompts/vitrin/rewrite@v1`) |
| `created_at` | `TIMESTAMPTZ` | NOT NULL, DEFAULT `NOW()` | Suggestion generation |
| `updated_at` | `TIMESTAMPTZ` | NOT NULL, DEFAULT `NOW()` | Review transition |

#### `job_snapshots`
Cached job posting requirements used for résumé tailoring and cover letter generation.

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | `UUID` | PK, default `gen_random_uuid()` | Unique identifier |
| `tenant_id` | `UUID` | NOT NULL, Indexed | Tenant boundary (RLS) |
| `owner_id` | `UUID` | NOT NULL, Indexed | User owner |
| `source` | `VARCHAR(30)` | NOT NULL, CHECK in (`text`, `url`, `jaryan`) | Input source |
| `ref` | `TEXT` | Nullable | URL or external posting reference |
| `text_hash` | `VARCHAR(64)` | NOT NULL | SHA-256 hash of original text |
| `title` | `VARCHAR(255)` | NOT NULL | Extracted job title |
| `employer_name` | `VARCHAR(255)` | Nullable | Employer company name |
| `requirements` | `JSONB` | NOT NULL | Array of `{text, kind: 'must'|'nice', skill_id}` |
| `language` | `VARCHAR(10)` | NOT NULL, DEFAULT `'fa'` | Dominant posting language |
| `fetched_at` | `TIMESTAMPTZ` | NOT NULL, DEFAULT `NOW()` | Snapshot timestamp |

#### `cover_letters`
Tailored application cover letters tied to a résumé and posting.

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | `UUID` | PK, default `gen_random_uuid()` | Letter identifier |
| `tenant_id` | `UUID` | NOT NULL, Indexed | Tenant boundary (RLS) |
| `owner_id` | `UUID` | NOT NULL, Indexed | User owner |
| `resume_id` | `UUID` | NOT NULL, FK -> `resumes(id)` ON DELETE CASCADE | Associated résumé |
| `job_snapshot_id`| `UUID` | Nullable, FK -> `job_snapshots(id)` ON DELETE SET NULL | Target job posting |
| `language` | `VARCHAR(10)` | NOT NULL, CHECK in (`fa`, `en`) | Letter language |
| `tone` | `VARCHAR(30)` | NOT NULL, DEFAULT `'formal'`, CHECK in (`formal`, `conversational`, `concise`) | Writing tone |
| `length` | `VARCHAR(20)` | NOT NULL, DEFAULT `'standard'`, CHECK in (`short`, `standard`) | Content length |
| `body` | `TEXT` | NOT NULL | Body text |
| `fact_refs` | `UUID[]` | NOT NULL | Grounding facts referenced |
| `status` | `VARCHAR(20)` | NOT NULL, DEFAULT `'draft'`, CHECK in (`draft`, `finalized`) | Workflow state |
| `created_at` | `TIMESTAMPTZ` | NOT NULL, DEFAULT `NOW()` | Creation timestamp |
| `updated_at` | `TIMESTAMPTZ` | NOT NULL, DEFAULT `NOW()` | Modification timestamp |

---

### 1.5 Exports & Share Links

#### `exports`
Rendered documents stored in object storage with round-trip ATS fidelity scores.

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | `UUID` | PK, default `gen_random_uuid()` | Export identifier |
| `tenant_id` | `UUID` | NOT NULL, Indexed | Tenant boundary (RLS) |
| `owner_id` | `UUID` | NOT NULL, Indexed | User owner |
| `version_id` | `UUID` | NOT NULL, FK -> `resume_versions(id)` ON DELETE CASCADE | Rendered version |
| `kind` | `VARCHAR(30)` | NOT NULL, CHECK in (`resume`, `cover_letter`) | Document type |
| `format` | `VARCHAR(20)` | NOT NULL, CHECK in (`pdf`, `docx`, `txt`) | Output format |
| `language` | `VARCHAR(10)` | NOT NULL, CHECK in (`fa`, `en`) | Rendered language |
| `template_id` | `VARCHAR(100)` | NOT NULL | Applied template |
| `file_id` | `VARCHAR(100)` | NOT NULL | ID in Core `files` service |
| `paper_size` | `VARCHAR(20)` | NOT NULL, DEFAULT `'A4'`, CHECK in (`A4`, `Letter`) | Sheet dimensions |
| `round_trip_score`| `REAL` | Nullable | ATS machine re-parse score (0.00 to 1.00) |
| `file_name` | `VARCHAR(255)` | NOT NULL | Download filename |
| `expires_at` | `TIMESTAMPTZ` | NOT NULL | 30-day cache expiration |
| `created_at` | `TIMESTAMPTZ` | NOT NULL, DEFAULT `NOW()` | Render completion |

#### `share_links`
Expiring, revocable links allowing external recruiters or mentors to view a résumé.

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | `UUID` | PK, default `gen_random_uuid()` | Share identifier |
| `tenant_id` | `UUID` | NOT NULL, Indexed | Tenant boundary (RLS) |
| `owner_id` | `UUID` | NOT NULL, Indexed | User owner |
| `target_id` | `UUID` | NOT NULL | Target `resumes(id)` or `resume_versions(id)` |
| `mode` | `VARCHAR(20)` | NOT NULL, CHECK in (`latest`, `fixed_version`) | Version resolution strategy |
| `token_hash` | `VARCHAR(64)` | NOT NULL, UNIQUE, Indexed | SHA-256 hash of secret bearer token |
| `name` | `VARCHAR(255)` | NOT NULL | User label (e.g., "Digikala Application") |
| `allow_download`| `BOOLEAN` | NOT NULL, DEFAULT TRUE | Permission to download PDF |
| `allow_comments`| `BOOLEAN` | NOT NULL, DEFAULT FALSE | Permission to leave mentor comments |
| `notify_on_first_view` | `BOOLEAN` | NOT NULL, DEFAULT TRUE | Dispatches notification on initial open |
| `first_viewed_at`| `TIMESTAMPTZ` | Nullable | Initial view timestamp |
| `view_count` | `INTEGER` | NOT NULL, DEFAULT 0 | Counter of successful visits |
| `expires_at` | `TIMESTAMPTZ` | Nullable | Optional link expiration |
| `revoked_at` | `TIMESTAMPTZ` | Nullable | Immediate invalidation timestamp |
| `created_at` | `TIMESTAMPTZ` | NOT NULL, DEFAULT `NOW()` | Generation timestamp |

---

### 1.6 Public Showcase & Inbox (`apps/pages`)

#### `pages`
The public professional page hosted at `vitrin.resana.ai/<username>`.

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | `UUID` | PK, default `gen_random_uuid()` | Page identifier |
| `tenant_id` | `UUID` | NOT NULL, Indexed | Tenant boundary (RLS) |
| `owner_id` | `UUID` | NOT NULL, UNIQUE, Indexed | User owner (1 page per user) |
| `username` | `VARCHAR(50)` | NOT NULL, UNIQUE, Indexed | URL path slug |
| `status` | `VARCHAR(20)` | NOT NULL, DEFAULT `'draft'`, CHECK in (`draft`, `published`, `unlisted`, `unpublished`, `suspended`) | Visibility state |
| `languages` | `TEXT[]` | NOT NULL, DEFAULT `ARRAY['fa']` | Enabled page locales |
| `theme` | `VARCHAR(30)` | NOT NULL, DEFAULT `'day'`, CHECK in (`day`, `night`, `dark-blue`) | Default theme |
| `sections` | `JSONB` | NOT NULL | Ordered configuration of portfolio blocks |
| `indexable` | `BOOLEAN` | NOT NULL, DEFAULT FALSE | Allow search engine indexing (SEO) |
| `contact_enabled` | `BOOLEAN` | NOT NULL, DEFAULT TRUE | Enable PoW CAPTCHA contact inbox |
| `custom_domain` | `VARCHAR(255)` | Nullable, UNIQUE | Verified vanity domain (after MVP) |
| `download_export_id` | `UUID` | Nullable, FK -> `exports(id)` ON DELETE SET NULL | Downloadable PDF attachment |
| `published_at` | `TIMESTAMPTZ` | Nullable | First public publication |
| `username_changed_at` | `TIMESTAMPTZ` | Nullable | Anti-churn cooldown timestamp |
| `suspended_reason` | `TEXT` | Nullable | Administrative moderation rationale |
| `created_at` | `TIMESTAMPTZ` | NOT NULL, DEFAULT `NOW()` | Record creation |
| `updated_at` | `TIMESTAMPTZ` | NOT NULL, DEFAULT `NOW()` | Record modification |

#### `page_messages`
Inbound messages received from public page visitors via the contact form.

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | `UUID` | PK, default `gen_random_uuid()` | Message identifier |
| `page_id` | `UUID` | NOT NULL, FK -> `pages(id)` ON DELETE CASCADE, Indexed | Target page |
| `sender_name` | `VARCHAR(100)` | NOT NULL | Visitor declared name |
| `sender_contact` | `VARCHAR(255)` | NOT NULL | Visitor email or phone |
| `sender_contact_hash` | `VARCHAR(64)` | NOT NULL, Indexed | SHA-256 for sender blocklists |
| `body` | `TEXT` | NOT NULL | Message body |
| `spam_score` | `REAL` | NOT NULL, DEFAULT 0.0 | Heuristic and AI spam probability |
| `status` | `VARCHAR(20)` | NOT NULL, DEFAULT `'new'`, CHECK in (`new`, `read`, `archived`, `spam`) | Message state |
| `read_at` | `TIMESTAMPTZ` | Nullable | Timestamp marked read |
| `created_at` | `TIMESTAMPTZ` | NOT NULL, DEFAULT `NOW()` | Receipt timestamp |

#### `page_stats_daily`
Aggregated, privacy-preserving daily visit statistics.

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | `UUID` | PK, default `gen_random_uuid()` | Identifier |
| `page_id` | `UUID` | NOT NULL, FK -> `pages(id)` ON DELETE CASCADE | Associated page |
| `date` | `DATE` | NOT NULL | Calendar date (UTC) |
| `views` | `INTEGER` | NOT NULL, DEFAULT 0 | Raw pageview hits |
| `uniques_hll` | `BYTEA` | NOT NULL | HyperLogLog cardinality buffer |
| `referrers` | `JSONB` | NOT NULL, DEFAULT `'{}'` | Domain count map (`{t.me: 14}`) |
| `countries` | `JSONB` | NOT NULL, DEFAULT `'{}'` | Country ISO code count map (`{IR: 28}`) |

*Index: `UNIQUE(page_id, date)`*

---

### 1.7 Asynchronous Task Management

#### `tasks`
Persistent state for all background operations consumed from `vitrin-int.tasks`.

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | `UUID` | PK, default `gen_random_uuid()` | Task ID |
| `tenant_id` | `UUID` | NOT NULL, Indexed | Tenant boundary (RLS) |
| `owner_id` | `UUID` | NOT NULL, Indexed | User owner |
| `kind` | `VARCHAR(50)` | NOT NULL | Operation name (e.g. `import.cv_file`, `ai.rewrite`, `render.export`) |
| `status` | `VARCHAR(20)` | NOT NULL, DEFAULT `'queued'`, CHECK in (`queued`, `running`, `succeeded`, `failed`, `cancelled`) | Task lifecycle |
| `progress` | `INTEGER` | NOT NULL, DEFAULT 0, CHECK (progress BETWEEN 0 AND 100) | Percent completion |
| `input_ref` | `TEXT` | Nullable | Reference pointer to input data |
| `result_ref` | `TEXT` | Nullable | Reference pointer to output data |
| `error_code` | `VARCHAR(100)` | Nullable | RFC 9457 error code on failure |
| `attempts` | `INTEGER` | NOT NULL, DEFAULT 0 | Execution retry counter |
| `quota_reservation_id` | `VARCHAR(100)` | Nullable | Idempotency token for Core billing |
| `created_at` | `TIMESTAMPTZ` | NOT NULL, DEFAULT `NOW()` | Queue timestamp |
| `finished_at` | `TIMESTAMPTZ` | Nullable | Completion timestamp |

---

## 2. State Machine Diagrams

### 2.1 Professional Page State Lifecycle (`Page`)
```mermaid
stateDiagram-v2
  [*] --> draft: Initial Creation
  draft --> published: Publish to Public
  draft --> unlisted: Publish with Link Only
  published --> unlisted: Restrict Visibility
  unlisted --> published: Make Public
  published --> unpublished: Owner Unpublishes (410 in 60s)
  unlisted --> unpublished: Owner Unpublishes
  unpublished --> published: Republish Public
  unpublished --> unlisted: Republish Link Only
  published --> suspended: Admin Action (Abuse/Takedown)
  unlisted --> suspended: Admin Action (Abuse/Takedown)
  suspended --> unpublished: Appeal Accepted / Restored
```

### 2.2 Asynchronous Task Lifecycle (`Task`)
```mermaid
stateDiagram-v2
  [*] --> queued: Enqueued to Kafka (vitrin-int.tasks)
  queued --> running: Worker Picks Up Task
  running --> succeeded: Process Completed Cleanly
  running --> failed: Error / Unrecoverable Violation
  running --> cancelled: User Revocation / Timeout
  failed --> [*]
  succeeded --> [*]
  cancelled --> [*]
```

### 2.3 Suggestion Lifecycle (`Suggestion`)
```mermaid
stateDiagram-v2
  [*] --> pending: AI Generates Suggestion (Fact-Locked)
  pending --> accepted: User Accepts Suggestion (Creates Version)
  pending --> edited: User Accepts with Manual Edits
  pending --> rejected: User Rejects Suggestion
  pending --> stale: Subsequent Edit Overrides Path
  pending --> blocked: Fact-Lock Verification Fails
```
