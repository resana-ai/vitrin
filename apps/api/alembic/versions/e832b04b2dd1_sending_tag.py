"""Bind email retries to the reviewed request without storing a copy of the message or password."""

import sqlalchemy as sa
from alembic import op

revision = "e832b04b2dd1"
down_revision = "c9d4e6a1b730"
branch_labels = None
depends_on = None


def upgrade() -> None:
    # Legacy deliveries remain viewable. Their original contents cannot be reconstructed.
    op.add_column("sendings", sa.Column("request_tag", sa.String(64), nullable=True))


def downgrade() -> None:
    op.drop_column("sendings", "request_tag")
