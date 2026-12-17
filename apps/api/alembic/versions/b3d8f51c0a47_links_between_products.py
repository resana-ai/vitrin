"""Milestones from Masir, jobs from Jaryan, counts of visits and downloads

Revision ID: b3d8f51c0a47
Revises: a1c4e7f20b35
"""

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision = "b3d8f51c0a47"
down_revision = "a1c4e7f20b35"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "milestones",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("owner_id", sa.String(64), nullable=False),
        sa.Column("roadmap_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("milestone_id", postgresql.UUID(as_uuid=True), nullable=False, unique=True),
        sa.Column("skill_ids", postgresql.JSONB(), nullable=False),
        sa.Column("finished_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("settled", sa.Boolean(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
    )
    op.create_index("ix_milestones_owner_id", "milestones", ["owner_id"])
    op.add_column("job_snapshots", sa.Column("source_ref", sa.String(100)))
    op.add_column("share_links", sa.Column("download_count", sa.Integer(), server_default="0", nullable=False))
    op.alter_column("share_links", "download_count", server_default=None)
    # nothing wrote daily counts before this revision
    op.create_unique_constraint("uq_page_stat_day", "page_stats_daily", ["page_id", "stat_date"])


def downgrade() -> None:
    op.drop_constraint("uq_page_stat_day", "page_stats_daily")
    op.drop_column("share_links", "download_count")
    op.drop_column("job_snapshots", "source_ref")
    op.drop_table("milestones")
