"""Next steps the person put away

Revision ID: e4c7a18b52f9
Revises: d7f2b04e8c31
"""

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision = "e4c7a18b52f9"
down_revision = "d7f2b04e8c31"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "put_away_steps",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("owner_id", sa.String(64), nullable=False),
        sa.Column("key", sa.String(120), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.UniqueConstraint("owner_id", "key", name="uq_put_away_step"),
    )
    op.create_index("ix_put_away_steps_owner_id", "put_away_steps", ["owner_id"])


def downgrade() -> None:
    op.drop_table("put_away_steps")
