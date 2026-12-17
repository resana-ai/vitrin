"""Core user ids, revocable links, pinned pages, files in Core, event bookkeeping

Rows were kept per ``tenant_id`` with UUID owners from a made-up identity. Everything here belongs to a
person, whose id in Resana Core is a string (``usr_…``).

Revision ID: a1c4e7f20b35
Revises: 6779ef7d8828
"""

from typing import Any

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision = "a1c4e7f20b35"
down_revision = "6779ef7d8828"
branch_labels = None
depends_on = None

TENANT = (
    "analyses cover_letters exports facts glossary_terms import_tasks job_snapshots page_messages page_stats_daily "
    "pages resumes share_links suggestions support_tickets tailorings"
).split()
OWNED = [t for t in TENANT if t not in ("page_messages", "page_stats_daily")]
UUID = postgresql.UUID(as_uuid=True)
JSON_LIST = sa.text("'[]'::jsonb")


def when(name: str, **kw: Any) -> sa.Column[Any]:
    return sa.Column(name, sa.DateTime(timezone=True), **kw)


def add(table: str, *columns: sa.Column[Any]) -> None:
    for column in columns:
        op.add_column(table, column)
    # defaults only fill the rows that exist; the application always sets a value
    for column in columns:
        if column.server_default is not None:
            op.alter_column(table, column.name, server_default=None)


def reference(table: str, column: str, target: str, ondelete: str, *, index: bool = False) -> None:
    op.create_foreign_key(f"{table}_{column}_fkey", table, target, [column], ["id"], ondelete=ondelete)
    if index:
        op.create_index(f"ix_{table}_{column}", table, [column])


def upgrade() -> None:
    for table in TENANT:
        op.drop_column(table, "tenant_id")
    for table in OWNED:
        op.alter_column(table, "owner_id", type_=sa.String(64), postgresql_using="owner_id::text")

    add("analyses", sa.Column("rubric_version", sa.String(40), nullable=False, server_default="ats-basic-1"))

    add(
        "cover_letters",
        sa.Column("resume_id", UUID, nullable=True),
        sa.Column("job_snapshot_id", UUID, nullable=True),
        sa.Column("language", sa.String(5), nullable=False, server_default="en"),
    )
    op.execute(
        "UPDATE cover_letters c SET resume_id = t.master_id, job_snapshot_id = t.job_snapshot_id "
        "FROM tailorings t WHERE t.id = c.tailoring_id"
    )
    op.alter_column("cover_letters", "resume_id", nullable=False)
    op.alter_column("cover_letters", "tailoring_id", nullable=True)
    op.drop_constraint("cover_letters_tailoring_id_fkey", "cover_letters", type_="foreignkey")
    reference("cover_letters", "tailoring_id", "tailorings", "SET NULL")
    reference("cover_letters", "resume_id", "resumes", "CASCADE", index=True)
    reference("cover_letters", "job_snapshot_id", "job_snapshots", "SET NULL")

    add(
        "exports",
        sa.Column("version_id", UUID, nullable=True),
        sa.Column("template_id", sa.String(100), nullable=False, server_default="ats_classic_v1"),
        sa.Column("file_id", sa.String(100), nullable=True),
        sa.Column("error", sa.String(200), nullable=True),
    )
    reference("exports", "version_id", "resume_versions", "CASCADE", index=True)
    op.alter_column("exports", "round_trip_score", nullable=True)
    # the old files were on one server's disk, and their scores were not measured
    op.execute("UPDATE exports SET status = 'failed', error = 'file_lost', round_trip_score = NULL")
    op.drop_column("exports", "file_path")

    add("facts", sa.Column("import_id", UUID, nullable=True), sa.Column("confidence", sa.Float, nullable=True))
    reference("facts", "import_id", "import_tasks", "SET NULL", index=True)

    add("import_tasks", sa.Column("error", sa.String(100), nullable=True))
    add(
        "job_snapshots",
        sa.Column("title", sa.String(255), nullable=True),
        sa.Column("company", sa.String(255), nullable=True),
    )

    add(
        "pages",
        sa.Column("indexable", sa.Boolean, nullable=False, server_default=sa.false()),
        sa.Column("resume_id", UUID, nullable=True),
        sa.Column("published_version_id", UUID, nullable=True),
        when("published_at", nullable=True),
        sa.Column("suspended_reason", sa.String(500), nullable=True),
    )
    reference("pages", "resume_id", "resumes", "SET NULL", index=True)
    reference("pages", "published_version_id", "resume_versions", "SET NULL")
    # a page showed whichever résumé came first; its owner now chooses one and publishes again
    op.execute("UPDATE pages SET status = 'unpublished' WHERE status IN ('published', 'unlisted')")
    op.drop_index("ix_pages_owner_id", "pages")
    op.create_index("ix_pages_owner_id", "pages", ["owner_id"], unique=True)

    add("page_messages", sa.Column("sender_contact", sa.String(100), nullable=False, server_default=""))
    add(
        "share_links",
        sa.Column("purpose", sa.String(100), nullable=True),
        sa.Column("allow_download", sa.Boolean, nullable=False, server_default=sa.false()),
        sa.Column("view_count", sa.Integer, nullable=False, server_default="0"),
        when("last_viewed_at", nullable=True),
        when("revoked_at", nullable=True),
    )
    add(
        "support_tickets",
        sa.Column("answer", sa.Text, nullable=True),
        sa.Column("answered_by", sa.String(64), nullable=True),
        when("answered_at", nullable=True),
    )
    add(
        "tailorings",
        sa.Column("org_id", sa.String(64), nullable=True),
        sa.Column("mode", sa.String(20), nullable=False, server_default="conservative"),
        sa.Column("language", sa.String(5), nullable=False, server_default="en"),
        sa.Column("needs_confirmation", postgresql.JSONB, nullable=False, server_default=JSON_LIST),
        sa.Column("changes", postgresql.JSONB, nullable=False, server_default=JSON_LIST),
    )
    op.create_index("ix_tailorings_org_id", "tailorings", ["org_id"])

    # events written before this never followed the manifest
    op.execute("DELETE FROM outbox_events WHERE published_at IS NULL")

    op.create_table(
        "badges",
        sa.Column("id", UUID, primary_key=True),
        sa.Column("owner_id", sa.String(64), nullable=False, index=True),
        sa.Column("source", sa.String(20), nullable=False),
        sa.Column("ref", sa.String(100), nullable=False),
        sa.Column("kind", sa.String(100), nullable=True),
        sa.Column("url", sa.String(500), nullable=True),
        sa.Column("revoked", sa.Boolean, nullable=False),
        sa.Column("shown", sa.Boolean, nullable=False),
        when("created_at", nullable=False, server_default=sa.func.now()),
        when("updated_at", nullable=False, server_default=sa.func.now()),
        sa.UniqueConstraint("source", "ref", name="uq_badge_ref"),
    )
    op.create_table(
        "page_reports",
        sa.Column("id", UUID, primary_key=True),
        sa.Column("page_id", UUID, sa.ForeignKey("pages.id", ondelete="CASCADE"), nullable=False, index=True),
        sa.Column("reason", sa.String(30), nullable=False),
        sa.Column("details", sa.Text, nullable=False),
        sa.Column("status", sa.String(20), nullable=False),
        when("created_at", nullable=False, server_default=sa.func.now()),
        when("updated_at", nullable=False, server_default=sa.func.now()),
    )
    op.create_table(
        "processed_events",
        sa.Column("id", sa.String(200), primary_key=True),
        when("processed_at", nullable=False, server_default=sa.func.now(), index=True),
    )
    op.create_table(
        "used_challenges",
        sa.Column("id", sa.String(64), primary_key=True),
        when("expires_at", nullable=False, index=True),
    )


def downgrade() -> None:
    raise NotImplementedError("Core's user ids do not fit the old UUID columns; restore a backup instead")
