"""What is refused or cannot be done yet holds up nobody else.

Revision ID: b7e4f1a92c05
Revises: a3b9d4c1f682
"""

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision = "b7e4f1a92c05"
down_revision = "a3b9d4c1f682"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("outbox_events", sa.Column("attempts", sa.Integer(), server_default="0", nullable=False))
    op.add_column("outbox_events", sa.Column("retry_at", sa.DateTime(timezone=True), nullable=True))
    op.add_column("outbox_events", sa.Column("refused_at", sa.DateTime(timezone=True), nullable=True))
    op.add_column("outbox_events", sa.Column("error", sa.String(200), nullable=True))
    op.create_table(
        "open_work",
        sa.Column("id", sa.String(200), nullable=False),
        sa.Column("kind", sa.String(16), nullable=False),
        sa.Column("body", postgresql.JSONB(), nullable=False),
        sa.Column("attempts", sa.Integer(), server_default="0", nullable=False),
        sa.Column("next_try_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column("refused_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("error", sa.String(200), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(op.f("ix_open_work_next_try_at"), "open_work", ["next_try_at"])


def downgrade() -> None:
    # a person's deletion or a payment may wait here, and the version before would try a refused event for ever
    left = sa.text(
        "SELECT (SELECT count(*) FROM open_work WHERE refused_at IS NULL)"
        " + (SELECT count(*) FROM outbox_events WHERE refused_at IS NOT NULL)"
    )
    if op.get_bind().scalar(left):
        raise RuntimeError("there are open rows or refused events: see docs/runbooks/open-work.md")
    op.drop_table("open_work")
    for name in ("error", "refused_at", "retry_at", "attempts"):
        op.drop_column("outbox_events", name)
