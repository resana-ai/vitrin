"""Identify each claim independently, even after an explicit retry resets the counter."""

import sqlalchemy as sa
from alembic import op

revision = "0d8a5380bd11"
down_revision = "f159e3a42bcd"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("ai_jobs", sa.Column("attempt_id", sa.Uuid(), nullable=True))


def downgrade() -> None:
    op.drop_column("ai_jobs", "attempt_id")
