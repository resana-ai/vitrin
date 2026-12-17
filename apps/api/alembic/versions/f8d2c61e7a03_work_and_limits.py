"""Work for a model in the background, limits over time, and indexes for lists and erasing

Revision ID: f8d2c61e7a03
Revises: e4c7a18b52f9
"""

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision = "f8d2c61e7a03"
down_revision = "e4c7a18b52f9"
branch_labels = None
depends_on = None

INDEXES = (
    ("resumes", "parent_id"),
    ("suggestions", "analysis_id"),
    ("tailorings", "job_snapshot_id"),
    ("tailorings", "master_id"),
    ("tailorings", "variant_id"),
    ("cover_letters", "job_snapshot_id"),
    ("cover_letters", "tailoring_id"),
    ("exports", "resume_id"),
    ("pages", "published_version_id"),
    ("import_tasks", "status"),
    ("support_tickets", "status"),
    ("page_reports", "status"),
    ("pages", "status"),
)


def upgrade() -> None:
    now = sa.func.now()
    op.create_table(
        "ai_jobs",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("owner_id", sa.String(64), nullable=False),
        sa.Column("org_id", sa.String(64), nullable=True),
        sa.Column("kind", sa.String(20), nullable=False),
        sa.Column("status", sa.String(20), nullable=False),
        sa.Column("input", postgresql.JSONB, nullable=False),
        sa.Column("result", postgresql.JSONB, nullable=True),
        sa.Column("error", sa.String(100), nullable=True),
        sa.Column("step", sa.String(20), nullable=True),
        sa.Column("done", sa.Integer, nullable=False),
        sa.Column("total", sa.Integer, nullable=False),
        sa.Column("tries", sa.Integer, nullable=False),
        sa.Column("seen_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=now, nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=now, nullable=False),
        sa.CheckConstraint("kind IN ('tailor', 'letter', 'story', 'import')", name="chk_ai_job_kind"),
        sa.CheckConstraint(
            "status IN ('queued', 'running', 'done', 'failed', 'cancelled')", name="chk_ai_job_status"
        ),
    )
    op.create_index("ix_ai_jobs_owner_id", "ai_jobs", ["owner_id"])
    op.create_index(
        "ix_ai_jobs_open", "ai_jobs", ["created_at"], postgresql_where=sa.text("status IN ('queued', 'running')")
    )
    op.create_table(
        "rate_windows",
        sa.Column("key", sa.String(64), primary_key=True),
        sa.Column("number", sa.BigInteger, primary_key=True),
        sa.Column("count", sa.Integer, nullable=False),
        sa.Column("ends_at", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_index("ix_rate_windows_ends_at", "rate_windows", ["ends_at"])
    for table, column in INDEXES:
        op.create_index(f"ix_{table}_{column}", table, [column])


def downgrade() -> None:
    for table, column in reversed(INDEXES):
        op.drop_index(f"ix_{table}_{column}", table)
    op.drop_table("rate_windows")
    op.drop_table("ai_jobs")
