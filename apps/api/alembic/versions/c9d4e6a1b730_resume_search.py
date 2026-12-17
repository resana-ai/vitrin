"""Résumés are found by title and job in the database, in one spelling

Revision ID: c9d4e6a1b730
Revises: b7e4f1a92c05
"""

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql
from vitrin_api.text import search_text

revision = "c9d4e6a1b730"
down_revision = "b7e4f1a92c05"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("resumes", sa.Column("search_text", sa.Text(), server_default="", nullable=False))
    resumes = sa.table(
        "resumes",
        sa.column("id", postgresql.UUID(as_uuid=True)),
        sa.column("title", sa.Text()),
        sa.column("label", sa.Text()),
        sa.column("target_job", postgresql.JSONB()),
        sa.column("search_text", sa.Text()),
    )
    connection = op.get_bind()
    for row in connection.execute(sa.select(resumes)).mappings().all():
        job = row["target_job"] or {}
        named = [str(job[key]) for key in ("title", "company") if job.get(key)]
        found_by = search_text(row["title"], row["label"], *named)
        connection.execute(sa.update(resumes).where(resumes.c.id == row["id"]).values(search_text=found_by))


def downgrade() -> None:
    op.drop_column("resumes", "search_text")
