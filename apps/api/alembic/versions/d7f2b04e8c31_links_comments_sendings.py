"""Password, own address and comments of share links; résumés sent by e-mail

Revision ID: d7f2b04e8c31
Revises: c5e1a93d7b20
"""

from typing import Any

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision = "d7f2b04e8c31"
down_revision = "c5e1a93d7b20"
branch_labels = None
depends_on = None

UUID = postgresql.UUID(as_uuid=True)
FLAGS = ("show_contacts", "allow_comments", "card", "by_mail")


def _times() -> list[sa.Column[Any]]:
    return [
        sa.Column(name, sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False)
        for name in ("created_at", "updated_at")
    ]


def upgrade() -> None:
    op.add_column("share_links", sa.Column("slug", sa.String(40)))
    op.create_unique_constraint("share_links_slug_key", "share_links", ["slug"])
    op.add_column("share_links", sa.Column("password_hash", sa.String(200)))
    op.add_column("share_links", sa.Column("failed_tries", sa.Integer(), server_default="0", nullable=False))
    op.add_column("share_links", sa.Column("locked_until", sa.DateTime(timezone=True)))
    for name in FLAGS:
        op.add_column("share_links", sa.Column(name, sa.Boolean(), server_default=sa.false(), nullable=False))
    # until now a link that offered the file also showed the contact details, and no other did
    op.execute("UPDATE share_links SET show_contacts = allow_download")
    for name in ("failed_tries", *FLAGS):
        op.alter_column("share_links", name, server_default=None)
    op.create_table(
        "share_comments",
        sa.Column("id", UUID, primary_key=True),
        sa.Column("owner_id", sa.String(64), nullable=False),
        sa.Column("link_id", UUID, sa.ForeignKey("share_links.id", ondelete="CASCADE"), nullable=False),
        sa.Column("resume_id", UUID, sa.ForeignKey("resumes.id", ondelete="CASCADE"), nullable=False),
        sa.Column("path", sa.String(200)),
        sa.Column("quote", sa.Text()),
        sa.Column("author", sa.String(60), nullable=False),
        sa.Column("text", sa.Text(), nullable=False),
        sa.Column("proposal", sa.Text()),
        sa.Column("status", sa.String(20), nullable=False),
        *_times(),
    )
    op.create_table(
        "sendings",
        sa.Column("id", UUID, primary_key=True),
        sa.Column("owner_id", sa.String(64), nullable=False),
        sa.Column("resume_id", UUID, sa.ForeignKey("resumes.id", ondelete="CASCADE"), nullable=False),
        sa.Column("link_id", UUID, sa.ForeignKey("share_links.id", ondelete="SET NULL")),
        sa.Column("version_no", sa.Integer(), nullable=False),
        sa.Column("recipient", sa.String(320), nullable=False),
        sa.Column("subject", sa.String(200), nullable=False),
        sa.Column("message_id", sa.String(100)),
        sa.Column("status", sa.String(20), nullable=False),
        *_times(),
    )
    for table in ("share_comments", "sendings"):
        for column in ("owner_id", "link_id", "resume_id"):
            op.create_index(f"ix_{table}_{column}", table, [column])


def downgrade() -> None:
    op.drop_table("sendings")
    op.drop_table("share_comments")
    for name in (*FLAGS, "locked_until", "failed_tries", "password_hash", "slug"):
        op.drop_column("share_links", name)
