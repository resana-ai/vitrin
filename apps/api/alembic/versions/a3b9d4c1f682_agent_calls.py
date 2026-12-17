"""A tool call of an agent acts once

Revision ID: a3b9d4c1f682
Revises: f8d2c61e7a03
"""

import sqlalchemy as sa
from alembic import op

revision = "a3b9d4c1f682"
down_revision = "f8d2c61e7a03"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "agent_calls",
        sa.Column("id", sa.String(64), primary_key=True),
        sa.Column("owner_id", sa.String(64), nullable=False),
        sa.Column("call", sa.String(64), nullable=False),
        sa.Column("answer", sa.Text, nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
    )
    op.create_index("ix_agent_calls_owner_id", "agent_calls", ["owner_id"])
    op.create_index("ix_agent_calls_created_at", "agent_calls", ["created_at"])


def downgrade() -> None:
    op.drop_table("agent_calls")
