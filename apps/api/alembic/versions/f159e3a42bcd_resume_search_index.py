"""Index normalized résumé labels and target-job search terms, never résumé body text."""

from alembic import op

revision = "f159e3a42bcd"
down_revision = "e832b04b2dd1"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.execute("CREATE EXTENSION IF NOT EXISTS pg_trgm")
    op.create_index(
        "ix_resumes_search_text",
        "resumes",
        ["search_text"],
        postgresql_using="gin",
        postgresql_ops={"search_text": "gin_trgm_ops"},
    )


def downgrade() -> None:
    # Leave the shared database extension in place for other indexes.
    op.drop_index("ix_resumes_search_text", table_name="resumes")
